import { tr } from '../../i18n/messages';
import { useReducedMotion } from './useReducedMotion';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  Animated,
  Easing,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

// React Native Web forwards touch-action to CSS so the grip owns its vertical drag.
const webGrip: (ViewStyle & { touchAction: 'none' }) | undefined =
  Platform.OS === 'web' ? { touchAction: 'none' } : undefined;

type Props = {
  id: string;
  title: string;
  leading?: ReactNode;
  edge: 'top' | 'bottom';
  onClose: () => void;
  dismissible?: boolean;
  discussion?: boolean;
  onShow?: () => void;
  backdropLabel?: string;
  children: (dismiss: (after?: () => void) => void) => ReactNode;
  footer?: (dismiss: (after?: () => void) => void) => ReactNode;
  // Replaces the close cross in the header (the sheet still closes from the backdrop and the grip).
  headerAction?: (dismiss: (after?: () => void) => void) => ReactNode;
};

export function SlidingSheet({
  id,
  title,
  leading,
  edge,
  onClose,
  dismissible = true,
  discussion = false,
  onShow,
  backdropLabel,
  children,
  footer,
  headerAction,
}: Props) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const top = edge === 'top';
  const reduced = useReducedMotion();
  const [extent, setExtent] = useState(height);
  const progress = useRef(new Animated.Value(0)).current;
  const panelHeight = useRef(height * 0.75);
  const closing = useRef(false);
  const dragging = useRef(false);
  const scrolled = useRef(0);
  const contentHeight = useRef(0);
  const viewport = useRef(0);
  const dragStart = useRef(1);
  const animate = useCallback(
    (to: number, done?: () => void) => {
      Animated.timing(progress, {
        toValue: to,
        duration: reduced ? 0 : discussion ? (to ? 165 : 140) : to ? 230 : 180,
        easing: to ? Easing.out(Easing.cubic) : Easing.in(Easing.quad),
        useNativeDriver: Platform.OS !== 'web',
      }).start(({ finished }) => {
        if (finished) done?.();
      });
    },
    [progress, reduced, discussion],
  );
  useEffect(() => {
    if (reduced != null && !closing.current && !dragging.current) animate(1);
  }, [reduced, animate]);
  useEffect(() => () => progress.stopAnimation(), [progress]);
  const dismiss = useCallback(
    (after?: () => void) => {
      if (!dismissible || closing.current) return;
      closing.current = true;
      Keyboard.dismiss();
      animate(0, () => {
        after?.();
        onClose();
      });
    },
    [animate, dismissible, onClose],
  );
  const sign = top ? -1 : 1;
  const controls = useRef({ animate, dismiss, dismissible });
  controls.current = { animate, dismiss, dismissible };
  // Keep gesture ownership when a filter option, location or server response repaints the sheet.
  const responders = useMemo(() => {
    function responder(handle: boolean, grab = false) {
      return PanResponder.create({
        onStartShouldSetPanResponder: () => grab && controls.current.dismissible,
        onMoveShouldSetPanResponderCapture: (_, g) => {
          if (
            !controls.current.dismissible ||
            closing.current ||
            sign * g.dy < 10 ||
            Math.abs(g.dy) < Math.abs(g.dx) * 1.5
          )
            return false;
          if (handle) return true;
          return top
            ? scrolled.current + viewport.current >= contentHeight.current - 2
            : scrolled.current <= 1;
        },
        onPanResponderGrant: () => {
          dragging.current = true;
          progress.stopAnimation((value) => {
            dragStart.current = value;
          });
        },
        onPanResponderMove: (_, g) => {
          progress.setValue(
            Math.max(0, Math.min(1, dragStart.current - (sign * g.dy) / panelHeight.current)),
          );
        },
        onPanResponderRelease: (_, g) => {
          dragging.current = false;
          if (sign * g.dy > Math.min(88, panelHeight.current * 0.18) || sign * g.vy > 0.65) {
            controls.current.dismiss();
          } else {
            controls.current.animate(1);
          }
        },
        onPanResponderTerminate: () => {
          dragging.current = false;
          if (!closing.current) controls.current.animate(1);
        },
      });
    }
    return { panel: responder(false), header: responder(true), grip: responder(true, true) };
  }, [progress, sign, top]);
  const grip = (
    <View testID="sheet-grip" accessible={false} style={[s.gripArea, discussion && { minHeight: 22 }, webGrip]} {...responders.grip.panHandlers}>
      <View style={[s.grip, discussion && { width: 38, height: 4, backgroundColor: '#BDD0D8' }]} />
    </View>
  );
  const translateY = useMemo(
    () => progress.interpolate({ inputRange: [0, 1], outputRange: [sign * extent, 0] }),
    [progress, sign, extent],
  );
  return (
    <Modal
      visible
      transparent
      onShow={onShow}
      animationType="none"
      presentationStyle="overFullScreen"
      statusBarTranslucent
      onRequestClose={() => dismiss()}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={[s.overlay, { justifyContent: top ? 'flex-start' : 'flex-end' }]}
        accessibilityViewIsModal
      >
        <Animated.View
          style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(23,41,50,0.25)', opacity: progress }]}
        >
          <Pressable
            accessibilityRole="button"
            disabled={!dismissible}
            accessibilityLabel={backdropLabel ?? tr('Dismiss panel')}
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
          {...responders.panel.panHandlers}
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
          <View testID="sheet-header" style={[s.header, discussion && s.discussionHeader, webGrip]} {...responders.header.panHandlers}>
            {discussion && <View style={s.close} />}
            {leading}
            <Text accessibilityRole="header" style={[s.title, (discussion || !!leading) && { flex: 1, textAlign: 'center' }]}>
              {title}
            </Text>
            {headerAction ? (
              headerAction(dismiss)
            ) : (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={tr('Close')}
                disabled={!dismissible}
                onPress={() => dismiss()}
                hitSlop={4}
                style={s.close}
              >
                <Text style={s.cross}>{tr('×')}</Text>
              </Pressable>
            )}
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
          {footer && <View style={[s.footer, discussion && s.discussionFooter]}>{footer(dismiss)}</View>}
          {top && grip}
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
const s = StyleSheet.create({
  overlay: { flex: 1 },
  panel: {
    width: '100%',
    alignSelf: 'center',
    maxWidth: 600,
    flexShrink: 1,
    backgroundColor: '#fff',
    overflow: 'hidden',
  },
  top: { borderBottomLeftRadius: 22, borderBottomRightRadius: 22 },
  bottom: { borderTopLeftRadius: 24, borderTopRightRadius: 24 },
  gripArea: { minHeight: 44, justifyContent: 'center', flexShrink: 0 },
  grip: { alignSelf: 'center', height: 5, width: 52, borderRadius: 4, backgroundColor: '#096477' },
  discussionHeader: {
    borderBottomColor: '#DFEAEE',
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 12,
    paddingBottom: 4,
  },
  discussionFooter: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#DFEAEE',
    paddingHorizontal: 14,
    paddingTop: 10,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    minHeight: 42,
  },
  title: { flexShrink: 1, fontFamily: 'AfacadFlux_700Bold', fontSize: 21, color: '#112936' },
  close: { flexShrink: 0, height: 44, width: 44, alignItems: 'center', justifyContent: 'center' },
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
