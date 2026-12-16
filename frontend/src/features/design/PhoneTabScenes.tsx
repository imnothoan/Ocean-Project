import { createContext, memo, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Animated, Easing, Platform, StyleSheet, View, useWindowDimensions } from 'react-native';
import { HomeMapCamera, type SavedMapCamera } from './homeMapCamera';
import { tabMotion } from './tabMotion';
import { useReducedMotion } from './useReducedMotion';

export const SceneActive = createContext(true);

// Hidden routes retain their own providers, map camera and scroll position.
// A memoized root still receives SceneActive changes, including focus effects.
const TabContent = memo(
  ({ content }: { active: boolean; content: ReactNode; revision?: object }) => <>{content}</>,
  (previous, next) => !next.active || (!!next.revision && previous.revision === next.revision),
);

const mapTab = '403:2759';
type Transition = NonNullable<ReturnType<typeof tabMotion>> & {
  from: string;
  fromPage: number;
  fade?: Animated.Value;
};
type History = { tab?: string; visited: string[]; page: number; transition?: Transition; laidOut?: boolean };

export function PhoneTabScenes({ tab, revision, content, detailInset, profileInHistory, profileVisible, memberId }: {
  tab?: string;
  revision?: object;
  content: ReactNode;
  detailInset: number;
  profileInHistory: boolean;
  profileVisible: boolean;
  memberId?: string;
}) {
  const { width } = useWindowDimensions();
  const reduced = useReducedMotion();
  const mapCamera = useRef<SavedMapCamera | null>(null);
  const [history, setHistory] = useState<History>(() => ({ tab, visited: tab ? [tab] : [], page: 0 }));
  const [position] = useState(() => new Animated.Value(0));
  const translateX = useMemo(() => Animated.multiply(position, -width), [position, width]);
  const { page, transition, laidOut } = history;

  if (history.tab !== tab) {
    const from = history.tab;
    const spec = from && tab && reduced === false ? tabMotion(from, tab) : undefined;
    // After a pushed detail, MapKit needs a fresh host at its saved camera.
    const visited = Platform.OS === 'ios' && !tab
      ? history.visited.filter((key) => key !== mapTab)
      : history.visited;
    setHistory({
      tab,
      visited: tab && !visited.includes(tab) ? [...visited, tab] : visited,
      page: spec && !spec.dissolve ? page + spec.direction : page,
      transition: spec && from
        ? { ...spec, from, fromPage: page, fade: spec.dissolve ? new Animated.Value(0) : undefined }
        : undefined,
    });
  }

  // Anchor an interrupted gesture at the last selected tab while the next one mounts.
  useLayoutEffect(() => {
    position.setValue(transition?.fromPage ?? page);
  }, [position, page, transition]);

  useEffect(() => {
    if (!transition || !laidOut) return;
    const options = {
      duration: reduced ? 0 : transition.duration,
      easing: transition.easeInOut ? Easing.bezier(0.42, 0, 0.58, 1) : Easing.bezier(0, 0, 0.58, 1),
      useNativeDriver: Platform.OS !== 'web',
      isInteraction: false,
    };
    const animation = transition.fade
      ? Animated.timing(transition.fade, { ...options, toValue: 1 })
      : Animated.timing(position, { ...options, toValue: page });
    animation.start(({ finished }) => {
      if (finished)
        setHistory((state) =>
          state.transition === transition ? { ...state, transition: undefined } : state,
        );
    });
    return () => animation.stop();
  }, [transition, laidOut, position, page, reduced]);

  const fromPage = transition?.fromPage ?? page;
  const leftPage = Math.min(page, fromPage);
  return (
    <View style={styles.viewport}>
      {/* A single native transform keeps both sides of a Figma push together. */}
      <Animated.View
        pointerEvents="box-none"
        style={[styles.track, {
          left: leftPage * width,
          width: (Math.abs(page - fromPage) + 1) * width,
          transform: [{ translateX }],
        }]}
      >
        {history.visited.map((key) => {
          const active = key === tab;
          const outgoing = key === transition?.from;
          // A zero-sized MapKit viewport drops its annotations while the tab is hidden.
          const hidden = Platform.OS === 'ios' && key === mapTab ? styles.hiddenMap : styles.gone;
          return (
            <View
              key={key}
              collapsable={false}
              pointerEvents={active ? 'auto' : 'none'}
              accessibilityElementsHidden={!active}
              importantForAccessibility={active ? 'auto' : 'no-hide-descendants'}
              style={[
                styles.track,
                { width, left: ((outgoing ? fromPage : page) - leftPage) * width },
                active ? styles.front : outgoing ? styles.leaving : hidden,
              ]}
            >
              <Animated.View style={[styles.scene, { opacity: active && transition?.fade ? transition.fade : 1 }]}>
                <HomeMapCamera.Provider value={key === mapTab ? mapCamera : null}>
                  <SceneActive.Provider value={active}>
                    <TabContent active={active} content={content} revision={revision} />
                  </SceneActive.Provider>
                </HomeMapCamera.Provider>
              </Animated.View>
              {active && transition && (
                <View
                  collapsable={false}
                  accessible={false}
                  pointerEvents="none"
                  style={styles.layoutProbe}
                  onLayout={() => setHistory((state) =>
                    state.transition === transition && !state.laidOut ? { ...state, laidOut: true } : state,
                  )}
                />
              )}
            </View>
          );
        })}
      </Animated.View>
      {profileInHistory && (
        <View key={memberId ?? 'directory'} pointerEvents={profileVisible ? 'auto' : 'none'}
          accessibilityElementsHidden={!profileVisible} importantForAccessibility={profileVisible ? 'auto' : 'no-hide-descendants'}
          aria-hidden={!profileVisible} style={[styles.detail, { bottom: detailInset }, !profileVisible && styles.hiddenDetail]}>
          <SceneActive.Provider value={profileVisible}>
            <TabContent active={profileVisible} content={content} />
          </SceneActive.Provider>
        </View>
      )}
      {!tab && !profileVisible && <View style={[styles.detail, { bottom: detailInset }]}>{content}</View>}
    </View>
  );
}
const styles = StyleSheet.create({
  detail: { ...StyleSheet.absoluteFill, overflow: 'hidden' },
  viewport: { flex: 1, overflow: 'hidden' },
  track: { position: 'absolute', top: 0, bottom: 0 },
  scene: { flex: 1 },
  front: { zIndex: 2 },
  leaving: { zIndex: 1 },
  gone: { display: 'none' },
  hiddenMap: { opacity: 0 },
  hiddenDetail: Platform.OS === 'web' ? { display: 'none' } : { opacity: 0 },
  layoutProbe: { position: 'absolute', top: 0, left: 0, width: 1, height: 1 },
});
