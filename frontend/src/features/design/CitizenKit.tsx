import { useId, type ReactNode } from 'react';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { colors } from '../../theme/tokens';
import { Mark, k } from './CommunityKit';

export const reef = require('../../../assets/figma/mobile/978c5.jpg');
export const shore = require('../../../assets/figma/mobile/1a451.jpg');
export const foam = '#E5F7FA';

export function Shade({ level = false }: { level?: boolean }) {
  const id = 'ocean' + useId().replace(/[^a-z0-9]/gi, '');
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient
            id={id}
            x1="0%"
            y1={level ? '68%' : '0%'}
            x2={level ? '100%' : '0%'}
            y2={level ? '32%' : '100%'}
          >
            <Stop
              offset={level ? '14.7%' : '0%'}
              stopColor={level ? '#40C1D4' : colors.navy}
              stopOpacity={level ? 1 : 0.02}
            />
            <Stop
              offset={level ? '77.9%' : '38%'}
              stopColor={level ? '#A0DFE8' : colors.navy}
              stopOpacity={level ? 1 : 0.28}
            />
            <Stop
              offset="100%"
              stopColor={level ? '#B6E6EB' : colors.navy}
              stopOpacity={level ? 1 : 0.92}
            />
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
}: {
  choices: { label: string; id?: string; name?: string; weight?: number }[];
  active: number;
  select: (index: number) => void;
}) {
  return (
    <View style={[k.row, { gap: 8, alignItems: 'stretch' }]}>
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
export function LevelSurface({ children }: { children: ReactNode }) {
  return (
    <View style={v.level}>
      <Shade level />
      <View pointerEvents="none" style={v.glow} />
      <View pointerEvents="none" style={[v.glow, { top: -48, right: -18, width: 140, height: 140 }]} />
      {children}
    </View>
  );
}
export function Meter({ ratio, gold = false }: { ratio: number; gold?: boolean }) {
  const value = Math.round(Math.max(0, Math.min(1, ratio || 0)) * 100);
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, now: value, max: 100 }}
      style={{
        backgroundColor: gold ? '#E5F7FA' : '#DCEFF3',
        height: gold ? 10 : 7,
        borderRadius: 8,
        overflow: 'hidden',
      }}
    >
      <View
        style={{
          width: `${value}%`,
          height: '100%',
          borderRadius: 8,
          backgroundColor: gold ? colors.warning : colors.aquaPressed,
        }}
      />
    </View>
  );
}
export const v = StyleSheet.create({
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
    backgroundColor: colors.primary,
    borderRadius: 22,
    overflow: 'hidden',
    padding: 18,
    gap: 12,
  },
  glow: {
    position: 'absolute',
    width: 206,
    height: 206,
    borderRadius: 120,
    top: -76,
    right: -52,
    backgroundColor: '#FFFFFF14',
  },
  outline: { borderWidth: 1, borderColor: '#CFE1EB', borderRadius: 18 },
  dock: {
    backgroundColor: 'white',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
});
