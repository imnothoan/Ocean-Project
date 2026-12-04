import { memo, useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, Easing, Platform, StyleSheet, View, useWindowDimensions } from 'react-native';
import { HomeMapCamera, type SavedMapCamera } from './homeMapCamera';
import { tabMotion } from './tabMotion';
import { useReducedMotion } from './useReducedMotion';

// Keep the previous route's providers with its native map and scroll view while hidden.
const TabContent = memo(
  ({ content }: { active: boolean; content: ReactNode }) => <>{content}</>,
  (_previous, next) => !next.active,
);

const mapTab = '403:2759';

type Transition = NonNullable<ReturnType<typeof tabMotion>> & { from: string; value: Animated.Value };
type History = { tab?: string; visited: string[]; transition?: Transition };

export function PhoneTabScenes({ tab, content }: { tab?: string; content: ReactNode }) {
  const { width } = useWindowDimensions();
  const reduced = useReducedMotion();
  const mapCamera = useRef<SavedMapCamera | null>(null);
  const [history, setHistory] = useState<History>(() => ({ tab, visited: tab ? [tab] : [] }));
  const [rest] = useState(() => ({ x: new Animated.Value(0), opacity: new Animated.Value(1) }));
  const { transition } = history;

  // Allocate the incoming and outgoing layers in the same render, before either can flash.
  if (history.tab !== tab) {
    const from = history.tab;
    const spec = from && tab && reduced === false ? tabMotion(from, tab) : undefined;
    // Keep MapKit alive between tabs. A pushed detail replaces its native host, so mount
    // a fresh map at the saved camera when the member returns from that screen.
    const visited = Platform.OS === 'ios' && !tab
      ? history.visited.filter((key) => key !== mapTab)
      : history.visited;
    setHistory({
      tab,
      visited: tab && !visited.includes(tab) ? [...visited, tab] : visited,
      transition: spec && from ? { ...spec, from, value: new Animated.Value(0) } : undefined,
    });
  }

  useEffect(() => {
    if (!transition) return;
    const animation = Animated.timing(transition.value, {
      toValue: 1,
      duration: reduced ? 0 : transition.duration,
      easing: transition.easeInOut ? Easing.bezier(0.42, 0, 0.58, 1) : Easing.bezier(0, 0, 0.58, 1),
      useNativeDriver: Platform.OS !== 'web',
      isInteraction: false,
    });
    animation.start(({ finished }) => {
      if (finished)
        setHistory((state) =>
          state.transition === transition ? { ...state, transition: undefined } : state,
        );
    });
    return () => animation.stop();
  }, [transition, reduced]);

  return (
    <View style={styles.viewport}>
      {history.visited.map((key) => {
        const active = key === tab;
        const outgoing = key === transition?.from;
        // A zero-sized MapKit viewport drops its annotations while the tab is hidden.
        const hidden = Platform.OS === 'ios' && key === mapTab ? styles.hiddenMap : styles.gone;
        // Keep both properties bound when a cached scene returns from a detail page.
        // The iOS native driver otherwise retains the last off-screen translation.
        let x: Animated.Value | Animated.AnimatedInterpolation<number> = rest.x;
        let opacity = rest.opacity;
        if (transition && (active || outgoing)) {
          const delta = transition.direction * width;
          if (transition.dissolve) {
            if (active) opacity = transition.value;
          } else {
            x = transition.value.interpolate({
              inputRange: [0, 1],
              outputRange: active ? [delta, 0] : [0, -delta],
            });
          }
        }
        return (
          <View
            key={key}
            collapsable={false}
            pointerEvents={active ? 'auto' : 'none'}
            accessibilityElementsHidden={!active}
            importantForAccessibility={active ? 'auto' : 'no-hide-descendants'}
            style={[
              StyleSheet.absoluteFill,
              active ? styles.front : outgoing ? styles.leaving : hidden,
            ]}
          >
            <Animated.View style={[styles.scene, { opacity, transform: [{ translateX: x }] }]}>
              <HomeMapCamera.Provider value={key === mapTab ? mapCamera : null}>
                <TabContent active={active} content={content} />
              </HomeMapCamera.Provider>
            </Animated.View>
          </View>
        );
      })}
      {!tab && <View style={StyleSheet.absoluteFill}>{content}</View>}
    </View>
  );
}
const styles = StyleSheet.create({
  viewport: { flex: 1, overflow: 'hidden' },
  scene: { flex: 1 },
  front: { zIndex: 2, opacity: 1 },
  leaving: { zIndex: 1, opacity: 1 },
  gone: { display: 'none' },
  hiddenMap: { opacity: 0 },
});
