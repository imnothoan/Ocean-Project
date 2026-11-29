import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Keyboard,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type Props = {
  id: string;
  title: string;
  edge: 'top' | 'bottom';
  onClose: () => void;
  children: (dismiss: (after?: () => void) => void) => ReactNode;
  footer?: (dismiss: (after?: () => void) => void) => ReactNode;
};

export function SlidingSheet({ id, title, edge, onClose, children, footer }: Props) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const top = edge === 'top';
  const [reduced, setReduced] = useState<boolean | null>(null);
  const [extent, setExtent] = useState(height);
  const progress = useRef(new Animated.Value(0)).current;
  const panelHeight = useRef(height * 0.75);
  const closing = useRef(false);
  const scrolled = useRef(0);
  const contentHeight = useRef(0);
  const viewport = useRef(0);
  const dragStart = useRef(1);
  useEffect(() => {
    let live = true;
    AccessibilityInfo.isReduceMotionEnabled().then(
      (v) => {
        if (live) setReduced(v);
      },
      () => {
        if (live) setReduced(false);
      },
    );
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => {
      live = false;
      sub.remove();
    };
  }, []);
  const animate = useCallback(
    (to: number, done?: () => void) => {
      Animated.timing(progress, {
        toValue: to,
        duration: reduced ? 0 : to ? 230 : 180,
        easing: to ? Easing.out(Easing.cubic) : Easing.in(Easing.quad),
        useNativeDriver: Platform.OS !== 'web',
      }).start(({ finished }) => {
        if (finished) done?.();
      });
    },
    [progress, reduced],
  );
  useEffect(() => {
    if (reduced != null && !closing.current) animate(1);
    return () => progress.stopAnimation();
  }, [reduced, animate, progress]);
  const dismiss = useCallback(
    (after?: () => void) => {
      if (closing.current) return;
      closing.current = true;
      Keyboard.dismiss();
      animate(0, () => {
        after?.();
        onClose();
      });
    },
    [animate, onClose],
  );
  const sign = top ? -1 : 1;
  const responder = (handle: boolean, grab = false) =>
    PanResponder.create({
      onStartShouldSetPanResponder: () => grab,
      onMoveShouldSetPanResponderCapture: (_, g) => {
        if (closing.current || sign * g.dy < 10 || Math.abs(g.dy) < Math.abs(g.dx) * 1.5) return false;
        if (handle) return true;
        return top
          ? scrolled.current + viewport.current >= contentHeight.current - 2
          : scrolled.current <= 1;
      },
      onPanResponderGrant: () =>
        progress.stopAnimation((value) => {
          dragStart.current = value;
        }),
      onPanResponderMove: (_, g) =>
        progress.setValue(
          Math.max(0, Math.min(1, dragStart.current - (sign * g.dy) / panelHeight.current)),
        ),
      onPanResponderRelease: (_, g) => {
        if (sign * g.dy > Math.min(88, panelHeight.current * 0.18) || sign * g.vy > 0.65) dismiss();
        else animate(1);
      },
      onPanResponderTerminate: () => animate(1),
    });
  const drag = responder(false);
  const handle = responder(true);
  const grip = (
    <View testID="sheet-grip" accessible={false} style={s.gripArea} {...responder(true, true).panHandlers}>
      <View style={s.grip} />
    </View>
  );
  const translateY = progress.interpolate({ inputRange: [0, 1], outputRange: [sign * extent, 0] });
  return (
    <Modal
      visible
      transparent
      animationType="none"
      presentationStyle="overFullScreen"
      statusBarTranslucent
      onRequestClose={() => dismiss()}
    >
      <View
        style={[s.overlay, { justifyContent: top ? 'flex-start' : 'flex-end' }]}
        accessibilityViewIsModal
      >
        <Animated.View
          style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(23,41,50,0.25)', opacity: progress }]}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close without applying"
            onPress={() => dismiss()}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
        <Animated.View
          testID={'frame-' + id}
          onAccessibilityEscape={() => dismiss()}
          onLayout={(e) => {
            const size = e.nativeEvent.layout.height;
            panelHeight.current = size;
            setExtent(size);
          }}
          {...drag.panHandlers}
          style={[
            s.panel,
            top ? s.top : s.bottom,
            {
              maxHeight: height - (top ? insets.bottom + 42 : insets.top + 36),
              paddingTop: top ? insets.top + 8 : 0,
              paddingBottom: top ? 0 : Math.max(insets.bottom, 12),
              transform: [{ translateY }],
            },
          ]}
        >
          {!top && grip}
          <View testID="sheet-header" style={s.header} {...handle.panHandlers}>
            <Text accessibilityRole="header" style={s.title}>
              {title}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close"
              onPress={() => dismiss()}
              hitSlop={4}
              style={s.close}
            >
              <Text style={s.cross}>×</Text>
            </Pressable>
          </View>
          <ScrollView
            style={{ flexGrow: 0, flexShrink: 1 }}
            contentContainerStyle={s.body}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            scrollEventThrottle={16}
            onLayout={(e) => {
              viewport.current = e.nativeEvent.layout.height;
            }}
            onContentSizeChange={(_, n) => {
              contentHeight.current = n;
            }}
            onScroll={(e) => {
              scrolled.current = e.nativeEvent.contentOffset.y;
            }}
          >
            {children(dismiss)}
          </ScrollView>
          {footer && <View style={s.footer}>{footer(dismiss)}</View>}
          {top && grip}
        </Animated.View>
      </View>
    </Modal>
  );
}
const s = StyleSheet.create({
  overlay: { flex: 1 },
  panel: {
    width: '100%',
    alignSelf: 'center',
    maxWidth: 600,
    backgroundColor: '#fff',
    overflow: 'hidden',
  },
  top: { borderBottomLeftRadius: 22, borderBottomRightRadius: 22 },
  bottom: { borderTopLeftRadius: 24, borderTopRightRadius: 24 },
  gripArea: { minHeight: 42, justifyContent: 'center', flexShrink: 0 },
  grip: { alignSelf: 'center', height: 5, width: 52, borderRadius: 4, backgroundColor: '#096477' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    minHeight: 42,
  },
  title: { fontFamily: 'AfacadFlux_700Bold', fontSize: 21, color: '#112936' },
  close: { height: 44, width: 44, alignItems: 'center', justifyContent: 'center' },
  cross: { fontSize: 28, lineHeight: 32, color: '#22343b' },
  body: { paddingHorizontal: 20, paddingBottom: 10, gap: 14 },
  footer: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 20,
    paddingTop: 8,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
});
