import { initials } from '../communityView';
import { Image } from 'expo-image';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { tr } from '../../../i18n/messages';
import { ProfileInterests } from '../FormChoices';
import { SlidingSheet } from '../SlidingSheet';
import { Frame } from '../components';
import { FlowSection, useLiveData } from '../live';

const fields = [
  ['666:4384', 'Full name', 80],
  ['666:4387', 'Username', 31],
  ['666:4392', 'Location', 150],
  ['666:4395', 'Bio', 150],
] as const;

// Figma 666:4366 · 11_UI_Edit_Profile
export function Frame11UiEditProfileScreen() {
  const { c, data } = useLiveData();
  const [confirming, setConfirming] = useState(false);
  const b = c.binding;
  const [focus, setFocus] = useState('');
  const uri = b.images['666:4376'];
  const name = b.fields['666:4384']?.value.trim() ?? '';
  return (
    <Frame
      toolbar={{ title: 'Edit profile', backId: '666:4369' }}
      id="666:4366"
      width={393}
      height={852}
      background="#fff"
    >
      <FlowSection top={128}>
        <View style={s.avatarRow}>
          <Pressable
            testID="666:4376"
            accessibilityRole="button"
            accessibilityLabel={tr('Choose profile photo')}
            style={s.avatar}
            onPress={b.actions['666:4376']}
          >
            {uri ? (
              <Image
                testID="profile-photo-preview"
                accessible={false}
                source={{ uri }}
                cachePolicy="memory"
                contentFit="cover"
                style={StyleSheet.absoluteFill}
              />
            ) : (
              <Text style={s.initial}>{name ? initials(name) : '+'}</Text>
            )}
          </Pressable>
          <View style={s.links}>
            <Pressable
              accessibilityRole="button"
              testID="666:4381"
              style={s.action}
              onPress={b.actions['666:4381']}
            >
              <Text style={s.change}>{tr('Change photo')}</Text>
            </Pressable>
            {!!uri && (
              <Pressable
                accessibilityRole="button"
                testID="removeAvatar"
                style={s.action}
                onPress={b.actions.removeAvatar}
              >
                <Text style={s.remove}>{tr('Remove photo')}</Text>
              </Pressable>
            )}
          </View>
        </View>
        {fields.map(([id, label, limit]) => {
          const field = b.fields[id];
          if (!field) return null;
          return (
            <View key={id} style={s.field}>
              <View style={s.row}>
                <Text style={s.label}>{tr(label)}</Text>
                {field.multiline && <Text style={s.counter}>{b.labels['666:4397']}</Text>}
              </View>
              <TextInput
                testID={id}
                accessibilityLabel={tr(label)}
                editable={data.hasProfile}
                value={field.value}
                onChangeText={field.update}
                placeholder={tr(label)}
                placeholderTextColor="#576f7d"
                maxLength={limit}
                autoCorrect={label !== 'Username'}
                autoCapitalize={label === 'Username' ? 'none' : label === 'Bio' ? 'sentences' : 'words'}
                multiline={field.multiline}
                returnKeyType={field.multiline ? 'default' : 'done'}
                onFocus={() => setFocus(id)}
                onBlur={() => setFocus('')}
                style={[s.input, field.multiline && s.bio, focus === id && s.focused]}
              />
            </View>
          );
        })}
        <ProfileInterests />
        <View style={s.actions}>
          <Pressable
            testID="666:4411"
            disabled={!data.hasProfile}
            accessibilityRole="button"
            onPress={b.actions['666:4411']}
            style={({ pressed }) => [s.button, s.save, pressed && s.pressed]}
          >
            <Text style={[s.primaryLabel, { color: '#091727' }]}>{tr('Save changes')}</Text>
          </Pressable>
          <Pressable
            testID="profile-sign-out"
            accessibilityRole="button"
            onPress={() => setConfirming(true)}
            style={({ pressed }) => [s.button, s.logout, pressed && s.pressed]}
          >
            <Text style={[s.primaryLabel, s.red]}>{tr('Sign out')}</Text>
          </Pressable>
        </View>
        {confirming && (
          <SlidingSheet
            id="sign-out"
            edge="bottom"
            title={tr('Sign out?')}
            onClose={() => setConfirming(false)}
          >
            {(dismiss) => (
              <View style={s.confirm}>
                <Text style={s.note}>
                  {tr('You’ll need to sign in again. Unsaved changes will be lost.')}
                </Text>
                <Pressable
                  testID="confirm-sign-out"
                  accessibilityRole="button"
                  onPress={() => dismiss(b.actions.signOut)}
                  style={[s.button, s.danger]}
                >
                  <Text style={s.primaryLabel}>{tr('Sign out')}</Text>
                </Pressable>
                <Pressable
                  testID="cancel-sign-out"
                  accessibilityRole="button"
                  onPress={() => dismiss()}
                  style={s.button}
                >
                  <Text style={s.change}>{tr('Cancel')}</Text>
                </Pressable>
              </View>
            )}
          </SlidingSheet>
        )}
      </FlowSection>
    </Frame>
  );
}
const s = StyleSheet.create({
  actions: { gap: 12, marginTop: 12, paddingBottom: 6 },
  button: {
    minHeight: 52,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 10,
  },
  save: { backgroundColor: '#43C4D6', borderRadius: 26 },
  primaryLabel: {
    color: '#fff',
    fontSize: 18,
    fontFamily: 'AfacadFlux_700Bold',
    textAlign: 'center',
  },
  logout: { borderColor: '#af3247', borderWidth: 1.5, backgroundColor: 'rgba(199, 44, 68, 0.06)' },
  pressed: { opacity: 0.72 },
  red: { color: '#9e2138' },
  confirm: { gap: 10, paddingBottom: 6 },
  note: {
    fontSize: 18,
    lineHeight: 24,
    fontFamily: 'AfacadFlux_400Regular',
    color: '#354e5e',
    marginBottom: 7,
  },
  danger: { backgroundColor: '#a02038' },
  avatarRow: { alignItems: 'center', gap: 4 },
  avatar: {
    width: 92,
    height: 92,
    borderRadius: 46,
    backgroundColor: '#D9F4EF',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  initial: { fontSize: 36, fontFamily: 'AfacadFlux_700Bold', color: '#075870' },
  links: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 },
  action: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 10 },
  change: { fontSize: 17, fontFamily: 'AfacadFlux_700Bold', color: '#006e86' },
  remove: { fontSize: 17, fontFamily: 'AfacadFlux_600SemiBold', color: '#973843' },
  field: { gap: 6, marginBottom: 6 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  label: { fontSize: 17, fontFamily: 'AfacadFlux_700Bold', color: '#25485d' },
  counter: { fontSize: 15, fontFamily: 'AfacadFlux_400Regular', color: '#516875' },
  input: {
    backgroundColor: '#F2F5F7',
    minHeight: 48,
    borderRadius: 13,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: '#F2F5F7',
    fontSize: 18,
    lineHeight: 24,
    fontFamily: 'AfacadFlux_400Regular',
    color: '#142b39',
  },
  bio: { minHeight: 76, textAlignVertical: 'top' },
  focused: { backgroundColor: '#fff', borderColor: '#00758d' },
});
