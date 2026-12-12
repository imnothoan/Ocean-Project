import { tr } from '../../i18n/messages';
import { colors } from '../../theme/tokens';
import { Wordmark } from '../../theme/Wordmark';
import Svg, { Circle, Path } from 'react-native-svg';
import { type ComponentRef, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { createRecoveryAuth, recoveryOrigin } from '../../lib/api';
import { requestPasswordReset, resendConfirmation, signIn, signUp } from './authService';
import { normalizeEmail, recoveryProof } from './recovery';

type Mode = 'signIn' | 'signUp' | 'confirmation' | 'reset' | 'verify' | 'password';
const headings: Record<Mode, string> = {
  signIn: 'Chào mừng trở lại',
  signUp: 'Tạo tài khoản',
  confirmation: 'Xác nhận tài khoản',
  reset: 'Quên mật khẩu',
  verify: 'Kiểm tra email',
  password: 'Chọn mật khẩu mới',
};
const submitLabels: Record<Mode, string> = {
  signIn: 'Đăng nhập',
  signUp: 'Đăng ký',
  confirmation: 'Quay lại đăng nhập',
  reset: 'Gửi email khôi phục',
  verify: 'Xác minh',
  password: 'Lưu mật khẩu mới',
};

function errorMessage(error: unknown) {
  const code = error && typeof error === 'object' && 'code' in error ? error.code : '';
  switch (code) {
    case 'email_address_invalid':
      return 'Máy chủ không chấp nhận địa chỉ này. Kiểm tra chính tả và dùng hộp thư có thể nhận email.';
    case 'email_address_not_authorized':
      return 'Dịch vụ email của dự án chưa cho phép gửi tới địa chỉ này. Quản trị viên cần cấu hình email gửi đi.';
    case 'signup_disabled':
      return 'Dự án đang tắt đăng ký tài khoản mới.';
    case 'weak_password':
      return 'Mật khẩu chưa đủ mạnh. Hãy dùng mật khẩu dài hơn với chữ hoa, chữ thường và số.';
    case 'invalid_credentials':
      return 'Email hoặc mật khẩu chưa đúng.';
    case 'otp_expired':
      return 'Liên kết hoặc mã đã hết hạn hoặc đã được sử dụng. Hãy yêu cầu một email mới.';
    case 'same_password':
      return 'Hãy chọn mật khẩu khác mật khẩu cũ.';
    case 'over_email_send_rate_limit':
      return 'Máy chủ đã giới hạn gửi email. Hãy kiểm tra hộp thư và thư rác. Nếu chưa nhận được thư, vui lòng thử lại sau.';
    case 'over_request_rate_limit':
      return 'Bạn đã gửi yêu cầu gần đây. Vui lòng chờ rồi thử lại.';
    default:
      return error instanceof Error ? error.message : 'Kiểm tra mạng rồi thử lại.';
  }
}

export function AuthScreen({
  keyboardOpen,
  onBack,
  onAuthenticated = onBack,
}: {
  keyboardOpen: boolean;
  onBack: () => void;
  onAuthenticated?: (warning?: string) => void;
}) {
  const { top, bottom } = useSafeAreaInsets();
  const availableHeight = useWindowDimensions().height - top - bottom;
  const compact = availableHeight < 720 || keyboardOpen;
  const short = availableHeight < 620;
  const emailInput = useRef<ComponentRef<typeof TextInput>>(null);
  const [displayName, setDisplayName] = useState('');
  const [focused, setFocused] = useState('');
  const passwordInput = useRef<ComponentRef<typeof TextInput>>(null);
  const [mode, setMode] = useState<Mode>('signIn');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const latestPassword = useRef('');
  const [visiblePassword, setVisiblePassword] = useState(false);
  const [proof, setProof] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [fieldError, setFieldError] = useState<{ field: 'email' | 'password'; message: string }>();
  const [resendAt, setResendAt] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const lock = useRef(false);
  useEffect(() => {
    if (!resendAt) return;
    const tick = () => setSeconds(Math.max(0, Math.ceil((resendAt - Date.now()) / 1000)));
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [resendAt]);
  const mounted = useRef(true);
  const recovery = useRef<ReturnType<typeof createRecoveryAuth> | null>(null);
  function releaseRecovery() {
    const client = recovery.current;
    recovery.current = null;
    if (client) void client.signOut({ scope: 'local' }).catch(() => {});
  }
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      releaseRecovery();
    };
  }, []);

  function updatePassword(text: string) {
    latestPassword.current = text;
    setPassword(text);
  }

  function changeMode(next: Mode, message = '') {
    Keyboard.dismiss();
    setFocused('');
    setMode(next);
    setVisiblePassword(false);
    updatePassword('');
    setProof('');
    setNotice(message);
    setFieldError(undefined);
    if (next !== 'password') releaseRecovery();
  }

  const showEmail = ['signIn', 'signUp', 'reset'].includes(mode);
  const showPassword = ['signIn', 'signUp', 'password'].includes(mode);
  async function submit(resend = false, enteredPassword = latestPassword.current) {
    if (lock.current) return;
    const address = normalizeEmail(email);
    if (resend && Date.now() < resendAt) return;
    Keyboard.dismiss();
    setNotice('');
    if (showEmail && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(address)) {
      setFieldError({ field: 'email', message: 'Hãy nhập địa chỉ email hợp lệ.' });
      return;
    }
    if (showPassword && (!enteredPassword || (mode !== 'signIn' && enteredPassword.length < 6))) {
      setFieldError({
        field: 'password',
        message: mode === 'signIn' ? 'Hãy nhập mật khẩu.' : 'Mật khẩu cần ít nhất 6 ký tự.',
      });
      return;
    }
    lock.current = true;
    setBusy(true);
    setFieldError(undefined);
    try {
      if (mode === 'confirmation' && !resend) {
        changeMode('signIn');
      } else if (mode === 'reset' || resend) {
        const { error } = resend
          ? await resendConfirmation(address)
          : await requestPasswordReset(address);
        if (error) throw error;
        if (!mounted.current) return;
        setResendAt(Date.now() + 60_000);
        if (resend) setNotice('Đã gửi lại liên kết xác nhận.');
        else changeMode('verify');
      } else if (mode === 'verify') {
        const input = recoveryProof(proof, address, recoveryOrigin);
        const client = createRecoveryAuth();
        recovery.current = client;
        const { data, error } = await client.verifyOtp(input);
        if (error || !data.session) throw error || new Error('Không thể xác minh liên kết.');
        if (!mounted.current) {
          await client.signOut({ scope: 'local' });
          return;
        }
        setEmail(data.session.user.email ?? address);
        changeMode('password');
      } else if (mode === 'password') {
        if (!recovery.current) {
          changeMode('reset');
          return;
        }
        const { error } = await recovery.current.updateUser({ password: enteredPassword });
        if (error) throw error;
        if (mounted.current) changeMode('signIn', 'Đã đổi mật khẩu. Bạn có thể đăng nhập.');
      } else {
        const { data, error } =
          mode === 'signIn'
            ? await signIn(address, enteredPassword)
            : await signUp(address, enteredPassword, displayName);
        if (!mounted.current) return;
        if (error?.code === 'email_not_confirmed') {
          changeMode('confirmation');
          return;
        }
        if (error) throw error;
        if (data.session)
          onAuthenticated(
            data.nameNotSaved
              ? 'Account created. You can add your display name in Edit profile.'
              : undefined,
          );
        else {
          setEmail(address);
          setResendAt(Date.now() + 60_000);
          changeMode('confirmation');
        }
      }
    } catch (error) {
      if (mode === 'verify') releaseRecovery();
      if (
        mounted.current &&
        error &&
        typeof error === 'object' &&
        'code' in error &&
        error.code === 'over_email_send_rate_limit'
      ) {
        setResendAt(Date.now() + 60_000);
      }
      if (mounted.current) setNotice(errorMessage(error));
    } finally {
      lock.current = false;
      if (mounted.current) setBusy(false);
    }
  }

  const subtitles: Record<Mode, string> = {
    signIn: 'Đăng nhập bằng email và mật khẩu của bạn.',
    signUp: 'Chọn email và mật khẩu để bắt đầu.',
    confirmation: 'Tài khoản này cần xác nhận. Mở liên kết trong email rồi quay lại đăng nhập.',
    reset: 'Nhập email của tài khoản để nhận liên kết đổi mật khẩu.',
    verify: 'Dán liên kết khôi phục hoặc nhập mã từ thư đặt lại mật khẩu.',
    password: tr('Đặt mật khẩu mới cho {email}', { email }),
  };

  const signingUp = mode === 'signUp';
  const back = () => (mode === 'signIn' ? onBack() : changeMode('signIn'));
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!busy) back();
      return true;
    });
    return () => subscription.remove();
  }, [back, busy]);
  function focusProps(field: string) {
    return {
      onFocus: () => setFocused(field),
      onBlur: () => setFocused((current) => (current === field ? '' : current)),
    };
  }
  const outline = (field: string) => [
    styles.input,
    short && styles.shortInput,
    focused === field && styles.focused,
    fieldError?.field === field && styles.invalid,
  ];
  const errorFor = (field: 'email' | 'password') =>
    fieldError?.field === field && (
      <Text accessibilityRole="alert" style={styles.fieldError}>
        {tr(fieldError.message)}
      </Text>
    );

  return (
    <SafeAreaView style={styles.safe} edges={['bottom', 'left', 'right']}>
      <KeyboardAvoidingView
        style={styles.fill}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={[styles.bar, short && styles.shortBar]}>
          <Pressable
            testID="auth-back"
            accessibilityRole="button"
            accessibilityLabel={tr('Back')}
            style={({ pressed }) => [styles.backTarget, pressed && styles.pressed]}
            disabled={busy}
            onPress={back}
          >
            <Svg
              width={24}
              height={24}
              viewBox="0 0 24 24"
              stroke={colors.primary}
              strokeWidth={2.2}
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <Path d="m14.5 5-7 7 7 7" />
            </Svg>
          </Pressable>
        </View>
        <ScrollView
          key={mode}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentInsetAdjustmentBehavior="never"
          contentContainerStyle={[styles.content, short && styles.shortContent]}
        >
          <View style={styles.spacer} />
          <View style={[styles.intro, compact && styles.compactIntro]}>
            {!keyboardOpen && (
              <Wordmark
                testID="auth-wordmark"
                maxFontSizeMultiplier={1.2}
                style={[styles.wordmark, compact && styles.compactWordmark]}
              />
            )}
            <Text accessibilityRole="header" style={[styles.heading, short && styles.shortHeading]}>
              {tr(headings[mode])}
            </Text>
            <Text style={[styles.subtitle, short && styles.shortSubtitle]}>
              {tr(subtitles[mode])}
            </Text>
          </View>
          <View style={[styles.form, compact && styles.compactForm]}>
            {signingUp && (
              <View style={styles.field}>
                <Text style={styles.label}>{tr('Display name (optional)')}</Text>
                <TextInput
                  testID="auth-name"
                  accessibilityLabel={tr('Display name (optional)')}
                  autoComplete="name"
                  autoCorrect={false}
                  autoCapitalize="words"
                  returnKeyType="next"
                  submitBehavior="submit"
                  maxLength={80}
                  onSubmitEditing={() => emailInput.current?.focus()}
                  editable={!busy}
                  value={displayName}
                  onChangeText={setDisplayName}
                  placeholder={tr('Name shown on your posts')}
                  placeholderTextColor={placeholder}
                  style={outline('name')}
                  {...focusProps('name')}
                />
              </View>
            )}
            {showEmail && (
              <View style={styles.field}>
                <Text style={styles.label}>Email</Text>
                <TextInput
                  ref={emailInput}
                  testID="auth-email"
                  accessibilityLabel="Email"
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="email"
                  keyboardType="email-address"
                  returnKeyType={showPassword ? 'next' : 'go'}
                  submitBehavior={showPassword ? 'submit' : 'blurAndSubmit'}
                  onSubmitEditing={() => {
                    if (showPassword) passwordInput.current?.focus();
                    else void submit();
                  }}
                  editable={!busy}
                  value={email}
                  onChangeText={(text) => {
                    setEmail(text);
                    if (fieldError?.field === 'email') setFieldError(undefined);
                  }}
                  placeholder="you@example.com"
                  placeholderTextColor={placeholder}
                  style={outline('email')}
                  {...focusProps('email')}
                />
                {errorFor('email')}
              </View>
            )}
            {showPassword && (
              <View style={styles.field}>
                <Text style={styles.label}>
                  {tr(mode === 'password' ? 'New password' : 'Mật khẩu')}
                </Text>
                <View style={[...outline('password'), styles.passwordRow]}>
                  <TextInput
                    key={mode}
                    ref={passwordInput}
                    testID="auth-password"
                    accessibilityLabel={tr(mode === 'password' ? 'New password' : 'Mật khẩu')}
                    secureTextEntry={!visiblePassword}
                    autoCapitalize="none"
                    autoCorrect={false}
                    editable={!busy}
                    autoComplete={
                      visiblePassword
                        ? 'off'
                        : mode === 'signIn'
                          ? 'current-password'
                          : 'new-password'
                    }
                    textContentType={
                      visiblePassword ? 'none' : mode === 'signIn' ? 'password' : 'newPassword'
                    }
                    placeholder={
                      mode === 'signIn' ? tr('Enter your password') : tr('At least 6 characters')
                    }
                    placeholderTextColor={placeholder}
                    value={password}
                    onChangeText={(text) => {
                      updatePassword(text);
                      if (fieldError?.field === 'password') setFieldError(undefined);
                    }}
                    onSubmitEditing={(e) =>
                      void submit(false, e.nativeEvent.text || latestPassword.current)
                    }
                    returnKeyType="go"
                    style={styles.passwordInput}
                    {...focusProps('password')}
                  />
                  <Pressable
                    testID="auth-password-toggle"
                    accessibilityRole="button"
                    accessibilityLabel={visiblePassword ? tr('Ẩn mật khẩu') : tr('Hiện mật khẩu')}
                    disabled={busy}
                    onPress={() => setVisiblePassword((value) => !value)}
                    style={styles.passwordToggle}
                  >
                    <Svg
                      width={24}
                      height={24}
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke={colors.ink}
                      strokeWidth={1.9}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <Path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
                      <Circle cx={12} cy={12} r={3} />
                      {visiblePassword && <Path d="M3 3L21 21" />}
                    </Svg>
                  </Pressable>
                </View>
                {errorFor('password')}
                {mode === 'signIn' && (
                  <Pressable
                    testID="auth-forgot"
                    accessibilityRole="button"
                    disabled={busy}
                    onPress={() => changeMode('reset')}
                    style={styles.forgot}
                  >
                    <Text style={styles.link}>{tr('Quên mật khẩu?')}</Text>
                  </Pressable>
                )}
              </View>
            )}
            {mode === 'verify' && (
              <View style={styles.field}>
                <Text style={styles.label}>{tr('Liên kết hoặc mã khôi phục')}</Text>
                <TextInput
                  testID="auth-recovery"
                  accessibilityLabel={tr('Liên kết hoặc mã khôi phục')}
                  autoComplete="one-time-code"
                  textContentType="oneTimeCode"
                  returnKeyType="go"
                  autoCapitalize="none"
                  autoCorrect={false}
                  editable={!busy}
                  value={proof}
                  onChangeText={setProof}
                  onSubmitEditing={() => void submit()}
                  style={outline('proof')}
                  {...focusProps('proof')}
                />
              </View>
            )}
            {!!notice && (
              <Text accessibilityLiveRegion="polite" style={styles.notice}>
                {tr(notice)}
              </Text>
            )}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={tr(submitLabels[mode])}
              accessibilityState={{ busy, disabled: busy }}
              disabled={busy}
              style={({ pressed }) => [
                styles.button,
                pressed && styles.buttonActive,
                busy && styles.buttonDisabled,
              ]}
              testID="auth-submit"
              onPress={() => void submit()}
            >
              {busy ? (
                <ActivityIndicator color={colors.primary} />
              ) : (
                <Text style={styles.buttonText}>{tr(submitLabels[mode])}</Text>
              )}
            </Pressable>
          </View>
          {(mode === 'confirmation' || mode === 'verify') && (
            <Pressable
              accessibilityRole="button"
              style={[styles.switchTarget, compact && styles.compactSwitch]}
              disabled={busy || (mode === 'confirmation' && seconds > 0)}
              onPress={() => (mode === 'confirmation' ? void submit(true) : changeMode('reset'))}
            >
              <Text style={styles.link}>
                {mode === 'verify'
                  ? tr('Yêu cầu email mới')
                  : seconds > 0
                    ? tr('Có thể gửi lại sau {seconds} giây', { seconds })
                    : tr('Gửi lại email xác nhận')}
              </Text>
            </Pressable>
          )}
          {showEmail && mode !== 'reset' && (
            <Pressable
              testID={signingUp ? 'auth-to-signin' : 'auth-to-signup'}
              accessibilityRole="button"
              disabled={busy}
              accessibilityLabel={tr(
                signingUp ? 'Đã có tài khoản? Đăng nhập' : 'Chưa có tài khoản? Đăng ký',
              )}
              onPress={() => changeMode(signingUp ? 'signIn' : 'signUp')}
              style={[styles.switchTarget, compact && styles.compactSwitch]}
            >
              <Text style={styles.switch}>
                {tr(signingUp ? 'Already have an account?' : 'New here?')}{' '}
                <Text style={styles.link}>{tr(signingUp ? 'Đăng nhập' : 'Đăng ký')}</Text>
              </Text>
            </Pressable>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const placeholder = '#526d7d';
const regular = 'AfacadFlux_400Regular';
const bold = 'AfacadFlux_700Bold';
const entry = {
  color: colors.navy,
  fontFamily: regular,
  fontSize: 18,
  paddingHorizontal: 16,
  paddingVertical: 12,
};
const styles = StyleSheet.create({
  safe: { backgroundColor: '#fff', flex: 1 },
  fill: { flex: 1 },
  bar: {
    width: '100%',
    maxWidth: 500,
    alignSelf: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    minHeight: 56,
  },
  backTarget: {
    height: 44,
    width: 44,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#e5f6fa',
    borderRadius: 22,
  },
  content: {
    width: '100%',
    maxWidth: 500,
    alignSelf: 'center',
    flexGrow: 1,
    paddingHorizontal: 26,
    paddingBottom: 18,
  },
  shortBar: { minHeight: 48 },
  shortContent: { paddingHorizontal: 16, paddingBottom: 6 },
  shortHeading: { fontSize: 27 },
  shortSubtitle: { fontSize: 16, lineHeight: 20 },
  shortInput: { minHeight: 48, paddingVertical: 8 },
  spacer: { flexGrow: 1, maxHeight: 55 },
  wordmark: { fontSize: 48, textAlign: 'center', marginBottom: 12 },
  compactWordmark: { fontSize: 39, marginBottom: 2 },
  intro: { paddingTop: 10, paddingBottom: 22, gap: 6 },
  compactIntro: { paddingTop: 4, paddingBottom: 4, gap: 2 },
  compactForm: { gap: 8, paddingVertical: 4 },
  compactSwitch: { marginTop: 2, minHeight: 44 },
  heading: { fontFamily: bold, fontSize: 31, color: colors.primary, textAlign: 'center' },
  subtitle: {
    fontFamily: regular,
    fontSize: 18,
    lineHeight: 23,
    color: colors.ink,
    textAlign: 'center',
  },
  form: { gap: 19, paddingVertical: 12 },
  field: { gap: 6 },
  label: { color: colors.navy, fontSize: 17, fontFamily: 'AfacadFlux_600SemiBold' },
  input: {
    ...entry,
    minHeight: 54,
    borderWidth: 1.5,
    borderColor: '#c4dce3',
    backgroundColor: '#f2fafc',
    borderRadius: 14,
  },
  focused: { borderColor: colors.primary, backgroundColor: colors.white },
  invalid: { borderColor: '#ad3743' },
  fieldError: { color: '#9c2337', fontSize: 16, lineHeight: 21, fontFamily: regular },
  passwordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 0,
    paddingVertical: 0,
  },
  passwordInput: {
    ...entry,
    flex: 1,
    minWidth: 0,
    paddingRight: 2,
    paddingVertical: 8,
    minHeight: 44,
  },
  passwordToggle: {
    width: 52,
    minHeight: 44,
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Material Page / Primary Buttons (39:8626).
  button: {
    backgroundColor: colors.aqua,
    marginTop: 6,
    borderRadius: 28,
    minHeight: 48,
    paddingVertical: 8,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonActive: { backgroundColor: colors.aquaPressed },
  buttonDisabled: { backgroundColor: colors.sky },
  buttonText: {
    color: colors.white,
    fontFamily: 'AfacadFlux_600SemiBold',
    fontSize: 20,
    lineHeight: 32,
    textAlign: 'center',
  },
  pressed: { opacity: 0.78 },
  link: {
    color: colors.primary,
    fontFamily: 'AfacadFlux_600SemiBold',
    fontSize: 17,
    textDecorationLine: 'underline',
  },
  forgot: { minHeight: 44, alignSelf: 'flex-end', justifyContent: 'center' },
  switchTarget: { marginTop: 16, alignSelf: 'center', minHeight: 48, justifyContent: 'center' },
  switch: { fontSize: 17, color: colors.ink, textAlign: 'center', fontFamily: regular },
  notice: {
    color: colors.ink,
    backgroundColor: '#e5f6fa',
    borderRadius: 12,
    padding: 12,
    fontSize: 16,
    fontFamily: regular,
  },
});
