import { useRef, type ComponentRef, type ReactNode } from 'react';
import { Keyboard, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Svg, { Path, Circle } from 'react-native-svg';
import { tr } from '../../i18n/messages';
import { Wordmark } from '../../theme/Wordmark';
import { useLiveData } from './live';

import { colors } from '../../theme/tokens';

// Limit the High Fidelity 2.0 toolbar to Community & Gamification.
const citizenDetails = new Set([
  '105:2895',
  '115:422',
  '666:2965',
  '119:3037',
  '666:3366',
  '666:4125',
  '666:3173',
  '666:4366',
  '218:2549',
  '670:4529',
  '238:299',
  '263:2756',
  '240:442',
  '670:4692',
  '670:5000',
  '670:5193',
  '244:550',
  '263:2582',
  '269:124',
  '272:204',
  '274:297',
  '682:5379',
  '682:5569',
  '682:5716',
]);

export function Bell({ size = 23 }: { size?: number }) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="#164b60"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <Path d="M18.4 9.5a6.4 6.4 0 0 0-12.8 0c0 4.2-2.2 5.1-2.2 6.7 0 .8.7 1.3 1.6 1.3h14c.9 0 1.6-.5 1.6-1.3 0-1.6-2.2-2.5-2.2-6.7ZM10 20.3a2.7 2.7 0 0 0 4 0" />
    </Svg>
  );
}

export function SearchHeader({ children }: { children: ReactNode }) {
  return <View style={s.brandHeader}>{children}</View>;
}

export function BrandHeader({ children, action }: { children?: ReactNode; action?: ReactNode }) {
  const { c, data } = useLiveData();
  const unread = data.notifications.filter((n) => !n.read_at).length;
  const id = c.id === '403:2759' ? '1378:689' : c.id === '230:1093' ? '892:2992' : 'inbox-' + c.id;
  return (
    <View style={s.brandHeader} testID={'brand-' + c.id}>
      <View style={s.row}>
        <Wordmark accessibilityRole="header" />
        <View style={s.icons}>
          {action}
          <Pressable
            testID={id}
            accessibilityRole="button"
            accessibilityLabel={tr('Notifications')}
            accessibilityValue={{ text: tr('{unread} alerts', { unread }) }}
            onPress={() => {
              Keyboard.dismiss();
              c.go('230:2075');
            }}
            style={({ pressed }) => [s.circle, s.outline, pressed && s.pressed]}
          >
            <Bell />
            {unread > 0 && <View style={s.dot} />}
          </Pressable>
        </View>
      </View>
      {children}
    </View>
  );
}

type SearchProps = {
  id: string;
  label: string;
  placeholder: string;
  value?: string;
  submit?: () => void;
  autoFocus?: boolean;
  onFinish?: () => void;
  filter?: { id: string; label: string; active: boolean; open: () => void };
} & ({ open: () => void; change?: never } | { open?: never; change: (text: string) => void });

function Magnifier() {
  return (
    <Svg
      width={22}
      height={22}
      viewBox="0 0 24 24"
      stroke="#234d62"
      strokeLinecap="round"
      fill="none"
      strokeWidth={2}
    >
      <Circle cx={10.5} cy={10.5} r={7.25} />
      <Path d="m16 16 5 5" />
    </Svg>
  );
}
export function SearchRow({
  id,
  label,
  placeholder,
  value = '',
  filter,
  open,
  change,
  submit,
  autoFocus,
  onFinish,
}: SearchProps) {
  const communityQuery = id === '666:2990' || id === '115:2700';
  const soft = ['666:3387', 'guide-query', 'catalog-query'].includes(id);
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  return (
    <View style={s.row}>
      {change ? (
        <View style={[s.search, soft ? s.soft : s.outline]}>
          <TextInput
            ref={input}
            autoFocus={autoFocus}
            autoCorrect={communityQuery ? false : undefined}
            onEndEditing={onFinish}
            testID={id}
            accessibilityLabel={label}
            placeholder={placeholder}
            placeholderTextColor="#536c79"
            value={value}
            onChangeText={change}
            onSubmitEditing={submit ?? Keyboard.dismiss}
            returnKeyType="search"
            style={[
              s.query,
              s.input,
              communityQuery && { fontSize: 17, outlineWidth: 0, outlineStyle: 'solid' },
            ]}
          />
          <Pressable
            style={s.circle}
            accessibilityRole="button"
            accessibilityLabel={submit ? tr('Search') : value ? tr('Clear search') : label}
            onPress={submit ?? (() => (value ? change('') : input.current?.focus()))}
          >
            {value && !submit ? <Text style={s.close}>×</Text> : <Magnifier />}
          </Pressable>
        </View>
      ) : (
        <Pressable
          testID={id}
          accessibilityRole="button"
          accessibilityLabel={label}
          onPress={open}
          style={({ pressed }) => [s.search, soft ? s.soft : s.outline, pressed && s.pressed]}
        >
          <Text style={s.query} numberOfLines={1}>
            {value || placeholder}
          </Text>
          <View style={s.circle}>
            <Magnifier />
          </View>
        </Pressable>
      )}
      {filter && (
        <Pressable
          testID={filter.id}
          accessibilityRole="button"
          accessibilityLabel={filter.label}
          accessibilityState={{ selected: filter.active }}
          onPress={() => {
            Keyboard.dismiss();
            filter.open();
          }}
          style={({ pressed }) => [
            s.circle,
            s.outline,
            filter.active && s.active,
            pressed && s.pressed,
          ]}
        >
          <Svg
            width={22}
            height={22}
            viewBox="0 0 24 24"
            stroke="#234d62"
            strokeWidth={1.9}
            strokeLinecap="round"
            fill="none"
            strokeLinejoin="round"
          >
            <Path d="M3 4h18v2l-7 8v5l-4 2v-7L3 6Z" />
          </Svg>
        </Pressable>
      )}
    </View>
  );
}

export type ToolbarProps = {
  title: string;
  titleId?: string;
  backId?: string;
  shortcut?: { id: string; kind: 'chat' | 'people' };
  back?: () => void;
  trailing?: ReactNode;
  transparent?: boolean;
};
/** A round toolbar button styled like Back, for the right-hand slot (`trailing`). */
export function ToolbarIconButton({
  label,
  onPress,
  testID,
  children,
}: {
  label: string;
  onPress: () => void;
  testID?: string;
  children: ReactNode;
}) {
  const { c } = useLiveData();
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [s.circle, citizenDetails.has(c.id) ? s.sky : s.surface, pressed && s.pressed]}
    >
      {children}
    </Pressable>
  );
}
export function ScreenHeader({ title, titleId, backId, back, trailing, shortcut, transparent }: ToolbarProps) {
  const { c } = useLiveData();
  const citizen = citizenDetails.has(c.id);
  return (
    <View testID={'toolbar-' + c.id} collapsable={false} style={[s.toolbar, transparent && { backgroundColor: 'transparent' }]}>
      <Pressable
        testID={backId}
        accessibilityRole="button"
        accessibilityLabel={tr('Back')}
        onPress={back ?? c.back}
        style={({ pressed }) => [s.circle, citizen ? s.sky : s.surface, pressed && s.pressed]}
      >
        <Svg
          width={24}
          height={24}
          viewBox="0 0 24 24"
          stroke="#244c61"
          strokeWidth={2.25}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <Path d="m14.5 5-7 7 7 7" />
        </Svg>
      </Pressable>
      <View style={s.center}>
        <View style={[s.surface, s.titlePlate, citizen && s.plate]}>
          <Text testID={titleId} accessibilityRole="header" style={[s.title, citizen && s.blueTitle]}>
            {(titleId && c.binding.labels[titleId]) || tr(title)}
          </Text>
        </View>
      </View>
      <View style={s.circle}>
        {shortcut ? (
          <Pressable
            testID={shortcut.id}
            accessibilityRole="button"
            style={[s.circle, s.surface]}
            accessibilityLabel={
              shortcut.kind === 'chat' ? tr('Event Group Chat') : tr('Event participants')
            }
            onPress={() => c.go(shortcut.kind === 'chat' ? '258:1078' : '258:978')}
          >
            <Svg
              width={28}
              height={28}
              viewBox="0 0 24 24"
              stroke="#21475c"
              fill="none"
              strokeWidth={1.9}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              {shortcut.kind === 'chat' ? (
                <Path d="M20.5 12a8.5 8.5 0 1 0-16 4L3 21l5-1.5A8.5 8.5 0 0 0 20.5 12ZM9 10h6m-6 4h3" />
              ) : (
                <Path d="M15 20a6 6 0 0 0-12 0M9 4a3.5 3.5 0 1 0 .01 0M16 5a3.5 3.5 0 0 1 0 6.5m1 3.5q4 1 4 5" />
              )}
            </Svg>
          </Pressable>
        ) : (
          trailing
        )}
      </View>
    </View>
  );
}
const s = StyleSheet.create({
  sky: { backgroundColor: colors.sky },
  soft: {
    flexDirection: 'row-reverse',
    backgroundColor: colors.surface,
    borderRadius: 17,
    paddingLeft: 2,
    paddingRight: 14,
  },
  plate: { backgroundColor: colors.sky, width: 211, borderRadius: 25, paddingHorizontal: 10 },
  blueTitle: { fontSize: 20, lineHeight: 24, color: colors.ink },
  brandHeader: {
    paddingHorizontal: 20,
    paddingTop: 4,
    paddingBottom: 9,
    gap: 8,
    width: '100%',
    maxWidth: 600,
    alignSelf: 'center',
    backgroundColor: '#fff',
  },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  icons: { flexDirection: 'row', gap: 8 },
  circle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outline: { borderWidth: 1, borderColor: '#bdd0da', backgroundColor: '#fff' },
  dot: {
    position: 'absolute',
    top: 7,
    right: 8,
    width: 11,
    height: 11,
    borderRadius: 6,
    backgroundColor: '#cc443a',
    borderColor: '#fff',
    borderWidth: 2,
  },
  search: {
    flex: 1,
    minWidth: 0,
    borderRadius: 25,
    paddingLeft: 15,
    flexDirection: 'row',
    alignItems: 'center',
  },
  query: {
    flex: 1,
    minWidth: 0,
    fontFamily: 'AfacadFlux_400Regular',
    fontSize: 16,
    color: '#385565',
  },
  input: { color: '#132f3d', paddingVertical: 8, minHeight: 44 },
  close: { fontSize: 25, color: '#284c60' },
  active: { backgroundColor: '#a0e3e8', borderColor: '#3d96a2' },
  toolbar: {
    width: '100%',
    maxWidth: 600,
    alignSelf: 'center',
    backgroundColor: '#fff',
    paddingHorizontal: 20,
    paddingVertical: 9,
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  center: { flex: 1, minWidth: 0, alignItems: 'center' },
  surface: { backgroundColor: '#a5e0f2' },
  titlePlate: {
    borderRadius: 21,
    paddingHorizontal: 15,
    paddingVertical: 8,
    minHeight: 44,
    justifyContent: 'center',
    maxWidth: '100%',
  },
  title: {
    fontFamily: 'AfacadFlux_700Bold',
    fontSize: 20,
    lineHeight: 24,
    color: '#21475c',
    textAlign: 'center',
  },
  pressed: { backgroundColor: '#cdeff5' },
});
