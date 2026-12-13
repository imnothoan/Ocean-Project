import { useId, type ReactNode } from 'react';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { colors } from '../../theme/tokens';
import { Mark, k } from './CommunityKit';

export const reef = require('../../../assets/figma/mobile/978c5.jpg');
export const shore = require('../../../assets/figma/mobile/1a451.jpg');
export const foam = '#E5F7FA';

function Shade() {
  const id = 'ocean' + useId().replace(/[^a-z0-9]/gi, '');
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id={id} x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0" stopColor={colors.navy} stopOpacity={0.02} />
            <Stop offset="0.38" stopColor={colors.navy} stopOpacity={0.28} />
            <Stop offset="1" stopColor={colors.navy} stopOpacity={0.92} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={'url(#' + id + ')'} />
      </Svg>
    </View>
  );
}

// High Fidelity 2.0 · 7839:2, 7841:167, 7854:1317, 7850:1283
export function Cover({
  source,
  tag,
  title,
  subtitle,
  open,
  height = 149,
  edge = false,
  testID,
  photoID,
  label,
}: {
  source?: number | { uri: string };
  tag?: string;
  title: string;
  subtitle?: string;
  open?: () => void;
  height?: number;
  edge?: boolean;
  testID?: string;
  photoID?: string;
  label?: string;
}) {
  const content = (
    <View
      style={{
        minHeight: height,
        borderRadius: edge ? 0 : 20,
        marginHorizontal: edge ? -20 : 0,
        overflow: 'hidden',
        backgroundColor: colors.primary,
        paddingHorizontal: edge ? 20 : 16,
        paddingVertical: 14,
        gap: 6,
      }}
    >
      {source && (
        <Image
          testID={photoID}
          accessible={false}
          source={source}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
        />
      )}
      <Shade />
      {!!tag && (
        <View style={v.tag}>
          <Text
            numberOfLines={2}
            style={[k.link, { fontSize: 14, lineHeight: 18, textTransform: 'uppercase' }]}
          >
            {tag}
          </Text>
        </View>
      )}
      <View style={{ flex: 1, minHeight: 12 }} />
      <Text numberOfLines={3} style={[edge ? v.head : v.title, { color: 'white' }]}>
        {title}
      </Text>
      {(!!subtitle || !!open) && (
        <View style={k.row}>
          <Text style={[k.text, k.grow, { color: 'white', lineHeight: 21 }]}>{subtitle}</Text>
          {open && <Mark name="arrow" color="white" size={19} />}
        </View>
      )}
    </View>
  );
  return open ? (
    <Pressable
      testID={testID}
      accessibilityLabel={label}
      accessibilityRole="button"
      onPress={open}
      style={({ pressed }) => ({ opacity: pressed ? 0.86 : 1 })}
    >
      {content}
    </Pressable>
  ) : (
    content
  );
}
export function Segments({
  choices,
  active,
  select,
  shortcuts = false,
}: {
  choices: { label: string; id?: string; name?: string; weight?: number }[];
  active: number;
  select: (index: number) => void;
  shortcuts?: boolean;
}) {
  return (
    <View style={[k.row, { gap: shortcuts ? 6 : 8, alignItems: 'stretch' }]}>
      {choices.map(({ label, id, name, weight }, index) => (
        <Pressable
          key={id || label}
          testID={id}
          accessibilityRole="button"
          accessibilityLabel={name || label}
          accessibilityState={{ selected: active === index }}
          aria-pressed={active === index}
          onPress={() => select(index)}
          style={{ flex: weight ?? 1, minWidth: 0, minHeight: 44, justifyContent: 'center' }}
        >
          {({ pressed }) => (
            <View
              style={[
                k.center,
                {
                  minHeight: 38,
                  borderRadius: 22,
                  paddingHorizontal: 4,
                  paddingVertical: 5,
                  backgroundColor: pressed
                    ? colors.sky
                    : active === index
                      ? colors.aqua
                      : colors.surface,
                },
                shortcuts && v.shortcut,
                shortcuts && active === index && v.activeShortcut,
                shortcuts && pressed && v.pressedShortcut,
              ]}
            >
              <Text
                style={[
                  k.link,
                  {
                    fontSize: choices.length > 3 ? 15 : 17,
                    textAlign: 'center',
                    color: index === active ? colors.navy : colors.ink,
                  },
                  shortcuts && v.shortcutLabel,
                ]}
              >
                {label}
              </Text>
            </View>
          )}
        </Pressable>
      ))}
    </View>
  );
}
// Original gradient and translucent rings from the Material page.
export function LevelSurface({
  children,
  profile = false,
}: {
  children: ReactNode;
  profile?: boolean;
}) {
  return (
    <View style={[v.level, profile && v.profile]}>
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Image
          testID={profile ? 'profile-level-sky' : undefined}
          accessible={false}
          contentFit="fill"
          source={require('../../../assets/figma/mobile/1f702.svg')}
          style={StyleSheet.absoluteFill}
        />
        <Image
          testID={profile ? 'profile-level-rings' : undefined}
          accessible={false}
          contentFit="contain"
          source={require('../../../assets/figma/mobile/2d12f.svg')}
          style={[v.glow, profile && v.profileGlow]}
        />
      </View>
      {children}
    </View>
  );
}
export const v = StyleSheet.create({
  shortcut: {
    flex: 1,
    minHeight: 44,
    borderRadius: 16,
    backgroundColor: '#E9F7FA',
    borderWidth: 1,
    borderColor: '#9ABFC8',
  },
  activeShortcut: { backgroundColor: '#A0E3E8', borderColor: '#3D96A2' },
  pressedShortcut: { backgroundColor: '#BCE5EC', borderColor: '#377B89' },
  shortcutLabel: { color: '#164E60', fontSize: 16, lineHeight: 20 },
  head: { fontFamily: 'AfacadFlux_700Bold', fontSize: 32, lineHeight: 36, color: colors.navy },
  title: { fontFamily: 'AfacadFlux_700Bold', fontSize: 26, lineHeight: 30, color: colors.navy },
  sub: { fontFamily: 'AfacadFlux_700Bold', fontSize: 22, lineHeight: 26, color: colors.navy },
  body: { fontFamily: 'AfacadFlux_400Regular', fontSize: 19, lineHeight: 24, color: colors.navy },
  tag: {
    backgroundColor: 'white',
    alignSelf: 'flex-start',
    borderRadius: 22,
    paddingHorizontal: 18,
    paddingVertical: 4,
  },
  level: {
    backgroundColor: '#CBEAEE',
    borderRadius: 22,
    overflow: 'hidden',
    padding: 18,
    gap: 12,
  },
  profile: { padding: 10, gap: 0, borderRadius: 20 },
  profileGlow: { width: 142, height: 142, top: -44, right: -18 },
  glow: { position: 'absolute', width: 176, height: 176, top: -60, right: -50 },
  outline: { borderWidth: 1, borderColor: '#CFE1EB', borderRadius: 18 },
  dock: {
    backgroundColor: 'white',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
});
