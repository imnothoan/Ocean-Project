import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { tr } from '../../i18n/messages';
import { eventPhotoUrl } from './eventPhotos';

// Photos zig-zag down the screen like the Figma recap. Each one slides in from the nearest screen
// edge while it scrolls up from the bottom, so ten photos keep arriving until the last one.
const lefts = [0.085, 0.23, 0.127, 0.17, 0.09]; // left edge as a share of the width, cycled
const ratios = [1.72, 1.55, 1.65, 1.5, 1.7];
const glows = ['#ffe28a', '#8fe3ae', '#9ddcee', '#ffc09a'];
const WIDTH = 0.65;
// The slide spans from the bottom edge up to a quarter of the screen: slow, so it is easy to watch.
const ENTER_FROM = 1;
const ENTER_TO = 0.25;

function Glow({ color, left }: { color: string; left: boolean }) {
  // One gradient id per colour: inline SVGs on web share a single id namespace.
  const id = 'glow' + color.slice(1);
  return (
    <Svg
      pointerEvents="none"
      width="120%"
      height="100%"
      style={{ position: 'absolute', top: 0, [left ? 'left' : 'right']: '-35%' }}
    >
      <Defs>
        <RadialGradient id={id} cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor={color} stopOpacity="0.32" />
          <Stop offset="1" stopColor={color} stopOpacity="0" />
        </RadialGradient>
      </Defs>
      <Rect width="100%" height="100%" fill={`url(#${id})`} />
    </Svg>
  );
}

// Soft colour behind the whole page. It sits under every card and photo, so it never tints them.
export function RecapBackdrop() {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <View style={{ flex: 1, overflow: 'hidden' }}>
        {Array.from({ length: 16 }, (_, i) => (
          <View key={i} style={{ height: 420 }}>
            <Glow color={glows[i % glows.length]} left={i % 2 === 0} />
          </View>
        ))}
      </View>
    </View>
  );
}

// Slides its children in from the left or right screen edge as they scroll up into view.
export function SlideIn({
  fromLeft,
  width,
  scrollY,
  children,
  style,
}: {
  fromLeft: boolean;
  width: number;
  scrollY: Animated.Value;
  children: ReactNode;
  style?: object;
}) {
  const { height: screen } = useWindowDimensions();
  const ref = useRef<{ measureInWindow: (done: (x: number, y: number) => void) => void }>(null);
  const current = useRef(0);
  useEffect(() => {
    const id = scrollY.addListener(({ value }) => {
      current.current = value;
    });
    return () => scrollY.removeListener(id);
  }, [scrollY]);
  // Where the block sits on screen with the list at rest: window y plus the scroll at that moment.
  const [rest, setRest] = useState<number>();
  const measure = () =>
    ref.current?.measureInWindow((_x, y) => {
      if (Number.isFinite(y)) setRest(y + current.current);
    });
  useEffect(() => {
    const t = setTimeout(measure, 60);
    return () => clearTimeout(t);
  }, [width, screen]);
  const top = rest == null ? undefined : scrollY.interpolate({ inputRange: [0, 1], outputRange: [rest, rest - 1] });
  const progress = top?.interpolate({
    inputRange: [screen * ENTER_TO, screen * ENTER_FROM],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });
  const away = (fromLeft ? -1 : 1) * width;
  return (
    <View ref={ref as never} onLayout={measure} style={{ justifyContent: 'center' }}>
      <Animated.View
        style={[
          style,
          {
            opacity: progress ? progress.interpolate({ inputRange: [0, 1], outputRange: [1, 0.15] }) : 0,
            transform: [
              { translateX: progress ? progress.interpolate({ inputRange: [0, 1], outputRange: [0, away] }) : 0 },
            ],
          },
        ]}
      >
        {children}
      </Animated.View>
    </View>
  );
}

export function RecapGallery({ paths, scrollY }: { paths: string[]; scrollY: Animated.Value }) {
  const { width } = useWindowDimensions();
  const full = Math.min(width, 600);
  return (
    <View style={{ width: full, marginHorizontal: -20, alignSelf: 'center', paddingVertical: 4 }}>
      {paths.map((path, i) => {
        const w = full * WIDTH;
        const h = w / ratios[i % ratios.length];
        return (
          <View key={path} style={{ paddingVertical: 7 }}>
            <SlideIn
              fromLeft={i % 2 === 0}
              width={full}
              scrollY={scrollY}
              style={{ marginLeft: full * lefts[i % lefts.length], width: w, height: h }}
            >
              <Image
                accessible
                accessibilityLabel={tr('Event recap photo') + ' ' + (i + 1)}
                source={{ uri: eventPhotoUrl(path) }}
                contentFit="cover"
                style={s.photo}
              />
            </SlideIn>
          </View>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  photo: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#43c4d6',
    backgroundColor: '#edfbff',
  },
});
