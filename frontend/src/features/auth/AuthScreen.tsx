import { tr } from '../../i18n/messages';
import { LanguageSettings } from '../design/LanguageSettings';
import { type ComponentRef, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { createRecoveryAuth, recoveryOrigin } from '../../lib/api';
import { requestPasswordReset, resendConfirmation, signIn, signUp } from './authService';
import { normalizeEmail, recoveryProof } from './recovery';
import { colors, radii, spacing, typography } from '../../theme/tokens';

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
  onBack,
  onAuthenticated = onBack,
}: {
  onBack: () => void;
  onAuthenticated?: () => void;
}) {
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
      setFieldError({ field: 'password', message: mode === 'signIn' ? 'Hãy nhập mật khẩu.' : 'Mật khẩu cần ít nhất 6 ký tự.' });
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
          mode === 'signIn' ? await signIn(address, enteredPassword) : await signUp(address, enteredPassword);
        if (!mounted.current) return;
        if (error?.code === 'email_not_confirmed') {
          changeMode('confirmation');
          return;
        }
        if (error) throw error;
        if (data.session) onAuthenticated();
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

  function link(label: string, press: () => void, testID?: string) {
    return (
      <Pressable testID={testID} accessibilityRole="button" disabled={busy} onPress={press} style={styles.switchTarget}>
        <Text style={styles.switch}>{label}</Text>
      </Pressable>
    );
  }
  return (
    <SafeAreaView style={styles.safe} edges={['bottom', 'left', 'right']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
          <Pressable
            accessibilityRole="button"
            style={styles.backTarget}
            disabled={busy}
            onPress={() => (mode === 'signIn' ? onBack() : changeMode('signIn'))}
          >
            <Text style={styles.back}>{tr('‹ Quay lại')}</Text>
          </Pressable>
          <LanguageSettings fromAuth />
          <Text style={styles.eyebrow}>OCEAN PROJECT</Text>
          <Text style={styles.heading}>{tr(headings[mode])}</Text>
          <Text style={styles.subtitle}>{tr(subtitles[mode])}</Text>
          <View style={styles.card}>
            {showEmail && (
              <>
                <Text style={styles.label}>EMAIL</Text>
                <TextInput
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
                  style={[styles.input, fieldError?.field === 'email' && styles.invalid]}
                />
                {fieldError?.field === 'email' && (
                  <Text accessibilityRole="alert" style={styles.fieldError}>{tr(fieldError.message)}</Text>
                )}
              </>
            )}
            {showPassword && (
              <>
                <Text style={styles.label}>
                  {mode === 'password' ? tr('MẬT KHẨU MỚI') : tr('MẬT KHẨU')}
                </Text>
                <View style={[styles.passwordRow, fieldError?.field === 'password' && styles.invalid]}>
                  <TextInput
                    key={mode}
                    ref={passwordInput}
                    testID="auth-password"
                    accessibilityLabel={tr('Mật khẩu')}
                    secureTextEntry={!visiblePassword}
                    autoCapitalize="none"
                    autoCorrect={false}
                    editable={!busy}
                    autoComplete={
                      visiblePassword ? 'off' : mode === 'signIn' ? 'current-password' : 'new-password'
                    }
                    textContentType={
                      visiblePassword ? 'none' : mode === 'signIn' ? 'password' : 'newPassword'
                    }
                    value={password}
                    onChangeText={(text) => {
                      updatePassword(text);
                      if (fieldError?.field === 'password') setFieldError(undefined);
                    }}
                    onSubmitEditing={e => void submit(false, e.nativeEvent.text || latestPassword.current)}
                    returnKeyType="go"
                    style={styles.passwordInput}
                  />
                  <Pressable
                    testID="auth-password-toggle"
                    accessibilityRole="button"
                    accessibilityLabel={visiblePassword ? tr('Ẩn mật khẩu') : tr('Hiện mật khẩu')}
                    disabled={busy}
                    onPress={() => setVisiblePassword((value) => !value)}
                    style={styles.passwordToggle}
                  >
                    <Text style={styles.toggleLabel}>{visiblePassword ? tr('Ẩn') : tr('Hiện')}</Text>
                  </Pressable>
                </View>
                {fieldError?.field === 'password' && (
                  <Text accessibilityRole="alert" style={styles.fieldError}>{tr(fieldError.message)}</Text>
                )}
              </>
            )}
            {mode === 'verify' && (
              <>
                <Text style={styles.label}>{tr('LIÊN KẾT HOẶC MÃ KHÔI PHỤC')}</Text>
                <TextInput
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
                  style={styles.input}
                />
              </>
            )}
            {notice ? (
              <Text accessibilityLiveRegion="polite" style={styles.subtitle}>
                {tr(notice)}
              </Text>
            ) : null}
            <Pressable
              accessibilityRole="button"
              disabled={busy}
              style={styles.button}
              testID="auth-submit"
              onPress={() => void submit()}
            >
              {busy ? (
                <ActivityIndicator color={colors.white} />
              ) : (
                <Text style={styles.buttonText}>{tr(submitLabels[mode])}</Text>
              )}
            </Pressable>
          </View>
          {mode === 'confirmation' && (
            <Pressable
              accessibilityRole="button"
              disabled={busy || seconds > 0}
              onPress={() => void submit(true)}
            >
              <Text style={styles.switch}>
                {seconds > 0
                  ? tr('Có thể gửi lại sau {seconds} giây', { seconds })
                  : tr('Gửi lại email xác nhận')}
              </Text>
            </Pressable>
          )}
          {mode === 'signIn' && link(tr('Quên mật khẩu?'), () => changeMode('reset'))}
          {mode === 'verify' && link(tr('Yêu cầu email mới'), () => changeMode('reset'))}
          {mode === 'signIn' && link(tr('Chưa có tài khoản? Đăng ký'), () => changeMode('signUp'), 'auth-to-signup')}
          {mode === 'signUp' && link(tr('Đã có tài khoản? Đăng nhập'), () => changeMode('signIn'), 'auth-to-signin')}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const actionColor = '#086c84';
const styles = StyleSheet.create({
  safe: { backgroundColor: '#F7FBFC', flex: 1 },
  content: { padding: spacing.xl },
  backTarget: { minHeight: 44, alignSelf: 'flex-start', justifyContent: 'center', paddingRight: 12, marginBottom: spacing.sm },
  back: {
    color: actionColor,
    fontSize: 14,
    fontWeight: '700',
  },
  eyebrow: {
    color: actionColor,
    ...typography.eyebrow,
    fontSize: 14,
    marginBottom: spacing.sm,
  },
  heading: { color: colors.navy, ...typography.title },
  subtitle: {
    color: colors.ink,
    ...typography.body,
    marginTop: spacing.sm,
    marginBottom: spacing.xxl,
  },
  card: {
    backgroundColor: colors.white,
    borderColor: colors.line,
    borderRadius: radii.xl,
    borderWidth: 1,
    padding: spacing.xl,
  },
  label: {
    color: colors.ink,
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 1,
    marginBottom: spacing.sm,
    marginTop: spacing.md,
  },
  input: {
    borderColor: colors.line,
    borderRadius: radii.md,
    borderWidth: 1,
    color: colors.ink,
    fontSize: 16,
    padding: spacing.md,
  },
  invalid: { borderColor: '#a63728' },
  fieldError: { color: '#933023', fontSize: 15, lineHeight: 21, marginTop: spacing.xs },
  passwordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: radii.md,
    borderColor: colors.line,
  },
  passwordInput: { flex: 1, minWidth: 0, color: colors.ink, fontSize: 16, padding: spacing.md },
  passwordToggle: { minWidth: 48, minHeight: 46, alignItems: 'center', justifyContent: 'center' },
  toggleLabel: { color: actionColor, fontWeight: '700', fontSize: 14 },
  button: {
    alignItems: 'center',
    backgroundColor: actionColor,
    borderRadius: radii.md,
    marginTop: spacing.xl,
    minHeight: 50,
    justifyContent: 'center',
  },
  buttonText: { color: colors.white, fontSize: 16, fontWeight: '800' },
  switchTarget: { minHeight: 44, justifyContent: 'center' },
  switch: {
    color: actionColor,
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
  },
});
