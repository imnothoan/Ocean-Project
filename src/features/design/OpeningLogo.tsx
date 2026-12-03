import { Image } from 'expo-image';
import { createContext, memo, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { tr } from '../../i18n/messages';
import { useDesignTypeface } from './DesignFonts';
import { useReducedMotion } from './useReducedMotion';

export const openingFrames = ['949:246', '949:253', '949:260', '949:267', '949:276'] as const;
export const FinishOpening = createContext(() => {});

// Use the prototype's five poses. Short transitions keep the map within reach on a phone.
const transitions = [
  { duration: 280, easing: Easing.bezier(1, 0, 0, 1) },
  { duration: 340, easing: Easing.linear },
  { duration: 200, easing: Easing.out(Easing.cubic) },
  { duration: 250, easing: Easing.inOut(Easing.sin) },
];
const mark = require('../../../assets/figma/mobile/5cbcd.png');
const ellipse = require('../../../assets/figma/mobile/5b616.svg');

export function OpeningLogo({ initial }: { initial: number }) {
  const finish = useContext(FinishOpening);
  const reduced = useReducedMotion();
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const scale = Math.min(window.width / 393, window.height / 852);
  const [value] = useState(() => new Animated.Value(initial));
  const [phase, setPhase] = useState(initial);
  const [laidOut, setLaidOut] = useState(false);
  const [ready, setReady] = useState(false);
  const finished = useRef(false);

  const imageReady = useCallback(() => setReady(true), []);
  const enterMap = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    finish();
  }, [finish]);
  useEffect(() => {
    if (reduced) {
      enterMap();
      return;
    }
    if (reduced === null || !laidOut || !ready) {
      const fallback = setTimeout(enterMap, 1600);
      return () => clearTimeout(fallback);
    }
    let active = true;
    let motion: Animated.CompositeAnimation;
    let hold: ReturnType<typeof setTimeout>;
    function show(index: number) {
      if (!active || finished.current) return;
      setPhase(index);
      const next = transitions[index];
      hold = setTimeout(
        () => {
          if (!next) {
            enterMap();
            return;
          }
          motion = Animated.timing(value, {
            toValue: index + 1,
            ...next,
            useNativeDriver: Platform.OS !== 'web',
            isInteraction: false,
          });
          motion.start(({ finished: reached }) => {
            if (reached) show(index + 1);
          });
        },
        next ? 150 : 250,
      );
    }
    show(initial);
    return () => {
      active = false;
      clearTimeout(hold);
      motion?.stop();
    };
  }, [enterMap, initial, laidOut, ready, reduced, value]);

  return (
    <View testID={'frame-' + openingFrames[phase]} onLayout={() => setLaidOut(true)} style={s.page}>
      <LogoArtwork value={value} scale={scale} onReady={imageReady} onError={enterMap} />
      <Pressable
        accessibilityRole="button"
        testID="open-map-now"
        accessibilityLabel={tr('Open map')}
        onPress={enterMap}
        style={({ pressed }) => [
          s.skip,
          { top: insets.top + 4, right: insets.right + 12 },
          pressed && s.pressed,
        ]}
      >
        <Text style={s.skipLabel}>{tr('Open map')}</Text>
      </Pressable>
    </View>
  );
}

// Keep one decoded mark and one native animation graph across every pose.
const LogoArtwork = memo(function LogoArtwork({
  value,
  scale,
  onReady,
  onError,
}: {
  value: Animated.Value;
  scale: number;
  onReady: () => void;
  onError: () => void;
}) {
  const typeface = useDesignTypeface('AfacadFlux_700Bold');
  const track = (inputRange: number[], outputRange: number[]) =>
    value.interpolate({ inputRange, outputRange, extrapolate: 'clamp' });
  const poses = [0, 1, 2, 3, 4];
  const scaled = (values: number[]) => values.map((n) => n * scale);
  const markX = track(poses, scaled([161, 162, 161, 32, 54]));
  // The authored landing spring passes the center, rebounds and settles.
  const markY = track(
    [0, 1, 1.5, 1.72, 1.87, 2, 3, 4],
    scaled([537, 268, 414, 377, 390, 386, 390, 390]),
  );
  return (
    <View
      pointerEvents="none"
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ width: 393 * scale, height: 852 * scale }}
    >
      <Animated.View
        style={[
          s.layer,
          {
            left: 60 * scale,
            top: 437 * scale,
            width: 283 * scale,
            height: 80 * scale,
            opacity: track([0, 0.85, 1], [1, 1, 0]),
            transform: [
              { translateY: track([0, 1], scaled([0, 39.6])) },
              { scale: track([0, 1], [1, 0.01]) },
            ],
          },
        ]}
      >
        <Image
          source={ellipse}
          contentFit="fill"
          style={StyleSheet.absoluteFill}
          accessible={false}
        />
      </Animated.View>
      <Animated.View
        style={[
          s.layer,
          {
            width: 80 * scale,
            height: 80 * scale,
            borderRadius: 40 * scale,
            overflow: 'hidden',
            opacity: track([0, 0.18, 0.48, 1], [0, 0, 1, 1]),
            transform: [
              { translateX: markX },
              { translateY: markY },
              { scale: track(poses, [0.8, 1.375, 1, 1, 1]) },
            ],
          },
        ]}
      >
        <Image
          source={mark}
          contentFit="cover"
          cachePolicy="memory-disk"
          style={StyleSheet.absoluteFill}
          accessible={false}
          onLoad={onReady}
          onError={onError}
        />
      </Animated.View>
      <Animated.View
        style={[
          s.layer,
          {
            top: 402 * scale,
            left: 153 * scale,
            opacity: track([3, 3.18, 4], [0, 0, 1]),
            transform: [{ translateX: track([3, 4], scaled([-22, 0])) }],
          },
        ]}
      >
        <Text
          allowFontScaling={false}
          style={[
            s.wordmark,
            typeface,
            { fontSize: 40 * scale, lineHeight: 48 * scale, letterSpacing: 0.5 * scale },
          ]}
        >
          <Text style={s.blue}>Blue</Text>Citizen
        </Text>
      </Animated.View>
    </View>
  );
});

const s = StyleSheet.create({
  page: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#a5e0f2' },
  layer: { position: 'absolute' },
  wordmark: { fontFamily: 'AfacadFlux_700Bold', color: '#144957' },
  blue: { color: '#43c4d6' },
  skip: {
    position: 'absolute',
    minHeight: 44,
    minWidth: 44,
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderRadius: 22,
  },
  pressed: { backgroundColor: '#8ed1e5' },
  skipLabel: { fontSize: 15, fontWeight: '600', color: '#145266' },
});
