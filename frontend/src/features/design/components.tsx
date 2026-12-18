import { tr } from '../../i18n/messages';
import { useDesignTypeface } from './DesignFonts';
import React, { createContext, isValidElement, useContext, useState } from 'react';
import {
  textSlots,
  phoneTextMetrics,
  controlGeometry,
  type Box,
  type ControlLayer,
} from './controlGeometry';
import { ContentOrigin } from './live';
import { ScreenHeader, type ToolbarProps } from './ScreenHeader';
import { TabScrolls } from './TabScrolls';
import { useTabLayout } from './OceanTabBar';
import { Image } from 'expo-image';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
  type TextStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type Layer = { node: string; box: Box };
export type Field = {
  onSubmit?: () => void;
  value: string;
  update: (value: string) => void;
  multiline?: boolean;
  placeholder?: string;
  keyboardType?: 'default' | 'numeric' | 'email-address';
};
export type Binding = {
  labels?: Record<string, string>;
  fields?: Record<string, Field>;
  actions?: Record<string, () => void>;
  tint?: Record<string, string>;
  images?: Record<string, string>;
  replacements?: Record<string, React.ReactNode>;
  hidden?: Set<string>;
  navigate: (id: string, source: string) => void;
};
export const Interaction = createContext<Binding & { linkActions?: Record<string, () => void> }>({
  navigate: () => {
    throw new Error('Missing frame navigator');
  },
});
const Geometry = createContext({
  scale: 1,
  offset: 0,
  fontScale: 1,
  inputs: {} as Record<string, Box>,
  texts: {} as Record<string, Box>,
  centered: new Set<string>(),
  buttons: {} as Record<string, Box>,
  logo: false,
});
function usePlacement([x, y, w, h]: Box) {
  const { scale, offset } = useContext(Geometry);
  return {
    position: 'absolute' as const,
    left: x * scale,
    top: (y - offset) * scale,
    width: w * scale,
    height: h * scale,
  };
}
export function Artwork({
  node,
  box,
  source,
  radius = 0,
  content: custom,
  fit = 'fill',
  imageBox,
}: Layer & {
  content?: React.ReactNode;
  source?: number;
  radius?: number;
  fit?: 'cover' | 'fill';
  imageBox?: Box;
}) {
  const style = usePlacement(box);
  const binding = useContext(Interaction);
  const { scale } = useContext(Geometry);
  if (binding.hidden?.has(node)) return null;
  const replacement = custom ?? binding.replacements?.[node];

  const uri = binding.images?.[node];
  const content =
    replacement ??
    (uri || source ? (
      <Image
        source={uri ? { uri } : source}
        accessible={false}
        contentFit={uri ? 'cover' : fit}
        cachePolicy="memory-disk"
        style={
          imageBox && !uri
            ? {
                position: 'absolute',
                left: imageBox[0] * scale,
                top: imageBox[1] * scale,
                width: imageBox[2] * scale,
                height: imageBox[3] * scale,
              }
            : StyleSheet.absoluteFill
        }
      />
    ) : null);
  const action = binding.actions?.[node];
  return action ? (
    <Pressable
      testID={node}
      accessibilityRole="button"
      accessibilityLabel={binding.labels?.[node] || tr('Open')}
      onPress={action}
      style={[style, { borderRadius: radius * scale, overflow: 'hidden' }]}
    >
      {content}
    </Pressable>
  ) : (
    <View
      pointerEvents={replacement ? 'auto' : 'none'}
      style={[style, { borderRadius: radius * scale, overflow: 'hidden' }]}
    >
      {content}
    </View>
  );
}
export function Surface({
  node,
  box,
  fill,
  radius = 0,
  stroke,
  shadow,
}: Layer & {
  fill: string;
  radius?: number;
  stroke?: [number, string];
  shadow?: [number, number, number, number, string];
}) {
  const style = usePlacement(box);
  const { scale } = useContext(Geometry);
  const binding = useContext(Interaction);
  if (binding.hidden?.has(node)) return null;
  const surface = [
    style,
    {
      backgroundColor: binding.tint?.[node] || fill,
      borderRadius: radius * scale,
      borderColor: stroke?.[1],
      borderWidth: stroke ? stroke[0] * scale : 0,
      boxShadow: shadow
        ? [
            {
              offsetX: shadow[0] * scale,
              offsetY: shadow[1] * scale,
              blurRadius: shadow[2] * scale,
              spreadDistance: shadow[3] * scale,
              color: shadow[4],
            },
          ]
        : undefined,
    },
  ];
  const action = binding.actions?.[node];
  return action ? (
    <Pressable
      testID={node}
      accessibilityRole="button"
      accessibilityLabel={binding.labels?.[node] || tr('Select')}
      onPress={action}
      style={surface}
    />
  ) : (
    <View pointerEvents="none" style={surface} />
  );
}
export function Copy({
  node,
  box,
  text,
  typeStyle,
  runs,
  lines,
}: Layer & {
  text: string;
  typeStyle: TextStyle;
  runs?: [number, number, string | null][];
  lines?: number;
}) {
  const binding = useContext(Interaction);
  const { scale, fontScale, inputs, texts, centered, buttons, logo } = useContext(Geometry);
  const typeface = useDesignTypeface(typeStyle.fontFamily);
  const font = typeStyle.fontSize || 14;
  const originalLine = typeStyle.lineHeight || font * 1.2;
  const slot = texts[node] ?? box;
  const field = binding.fields?.[node];
  const { size, line } = logo
    ? { size: font * scale, line: Math.ceil(originalLine * scale) }
    : phoneTextMetrics(font, originalLine, scale, fontScale, !!field);
  const label = binding.labels?.[node] ?? tr(text);
  const authoredLines = Math.max(Math.round(box[3] / originalLine), label.split(/\r\n|\r|\n/).length);
  const lineCount = lines ?? Math.max(1, authoredLines, Math.floor((slot[3] * scale + 1) / line));
  const position = usePlacement([slot[0], slot[1], slot[2], Math.max(slot[3], lineCount * line / scale)]);

  const plate = inputs[node];
  const editPosition = usePlacement(plate || box);
  const buttonPosition = usePlacement(buttons[node] ?? box);
  if (binding.hidden?.has(node)) return null;
  const style: TextStyle = {
    ...typeStyle,
    ...typeface,
    textAlign: centered.has(node) ? 'center' : typeStyle.textAlign,
    fontSize: size,
    lineHeight: line,
    letterSpacing: (typeStyle.letterSpacing || 0) * scale,
    includeFontPadding: false,
    color: binding.tint?.[node] || typeStyle.color,
  };
  if (field)
    return (
      <TextInput
        testID={node}
        accessibilityLabel={tr(field.placeholder || text)}
        value={field.value}
        onChangeText={field.update}
        placeholder={tr(field.placeholder ?? text)}
        placeholderTextColor={typeStyle.color}
        onSubmitEditing={field.onSubmit}
        returnKeyType={field.onSubmit ? 'go' : field.multiline ? 'default' : 'done'}
        keyboardType={field.keyboardType}
        multiline={field.multiline}
        allowFontScaling={false}
        style={[
          editPosition,
          style,
          {
            padding: 0,
            paddingLeft: plate ? Math.max(0, box[0] - plate[0]) * scale : 0,
            paddingRight: plate ? Math.min(14, Math.max(4, box[0] - plate[0])) * scale : 0,
            paddingTop: plate && field.multiline ? Math.max(0, box[1] - plate[1]) * scale : 0,
            textAlignVertical: field.multiline ? 'top' : 'center',
          },
        ]}
      />
    );
  const content = (
    <Text allowFontScaling={false} numberOfLines={lineCount} ellipsizeMode="tail" style={style}>
      {runs && label === text && !binding.tint?.[node]
        ? runs.map(([start, end, color]) => (
            <Text key={start} style={{ color: color ?? style.color }}>
              {text.slice(start, end)}
            </Text>
          ))
        : label}
    </Text>
  );
  const action = binding.actions?.[node];
  return action ? (
    <Pressable
      testID={node}
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={action}
      hitSlop={5}
      style={buttons[node] ? buttonPosition : [position, { overflow: 'hidden' }]}
    >
      {buttons[node] ? (
        <View
          pointerEvents="none"
          style={[position, {
            left: position.left - buttonPosition.left,
            top: position.top - buttonPosition.top,
            overflow: 'hidden',
          }]}
        >
          {content}
        </View>
      ) : content}
    </Pressable>
  ) : (
    <View pointerEvents="none" style={[position, { overflow: 'hidden' }]}>
      {content}
    </View>
  );
}
export function Link({ node, box, to, label }: Layer & { to: string; label: string }) {
  const { buttons } = useContext(Geometry);
  const style = usePlacement(buttons[node] ?? box);
  const binding = useContext(Interaction);
  if (binding.hidden?.has(node) || binding.fields?.[node]) return null;
  return (
    <Pressable
      testID={node}
      accessibilityRole="button"
      accessibilityLabel={binding.labels?.[node] || tr(label)}
      hitSlop={{
        left: Math.min(7, Math.max(0, (44 - style.width) / 2)),
        right: Math.min(7, Math.max(0, (44 - style.width) / 2)),
        top: Math.min(7, Math.max(0, (44 - style.height) / 2)),
        bottom: Math.min(7, Math.max(0, (44 - style.height) / 2)),
      }}
      style={style}
      onPress={
        binding.linkActions?.[node] || binding.actions?.[node] || (() => binding.navigate(to, node))
      }
    />
  );
}
/** A tap target laid over a Figma box, for screens that wire their own handler. */
export function Hotspot({
  box,
  testID,
  label,
  onPress,
}: {
  box: Box;
  testID: string;
  label: string;
  onPress: () => void;
}) {
  const style = usePlacement(box);
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={style}
    />
  );
}
export function Footer(_props: { top: number }) {
  return null;
}
// These screens have no inline editor. A modal owns the keyboard and its inset.
// Reflowing the feed behind it also moves the post the member is replying to.
export function hasModalComposer(id: string) {
  return id === '101:2769' || id === '105:2895' || id === '119:3037';
}

// Badge pages use the same floating dock as the Community feed. Put the
// clearance inside the scroll content instead of cropping the entire screen.
export function badgeDock(id: string) {
  return id === '218:2549' || id === '670:4529';
}

export function useKeyboardOpen(enabled = true) {
  const [keyboardOpen, setKeyboardOpen] = React.useState(() => enabled && Keyboard.isVisible());
  React.useEffect(() => {
    if (!enabled) return;
    setKeyboardOpen(Keyboard.isVisible());
    const show = Keyboard.addListener('keyboardDidShow', () => setKeyboardOpen(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboardOpen(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, [enabled]);
  return enabled && keyboardOpen;
}

export function PhoneTabPage({
  id,
  header,
  scroll = true,
  children,
}: {
  id: string;
  header: React.ReactNode;
  scroll?: boolean | 'list';
  children: React.ReactNode;
}) {
  const scrolls = useContext(TabScrolls);
  const { clearance } = useTabLayout();
  const insets = useSafeAreaInsets();
  const width = Math.min(useWindowDimensions().width, 600);
  const keyboard = useKeyboardOpen(!hasModalComposer(id));
  return (
    <KeyboardAvoidingView
      enabled={!hasModalComposer(id)}
      testID={'frame-' + id}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={{
        flex: 1,
        backgroundColor: '#fff',
        alignItems: 'center',
        paddingTop: insets.top,
      }}
    >
      {header}
      {scroll === 'list' ? (
        <View style={{ width, flex: 1 }}>{children}</View>
      ) : scroll ? (
        <ScrollView
          ref={el => { scrolls[id] = el; }}
          style={{ width, flex: 1 }}
          scrollIndicatorInsets={{ bottom: keyboard ? 0 : clearance }}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            paddingHorizontal: 20,
            paddingTop: 10,
            paddingBottom: 12 + (keyboard ? 0 : clearance),
            gap: 14,
          }}
        >
          {children}
        </ScrollView>
      ) : (
        <View
          style={{
            width,
            flex: 1,
            paddingHorizontal: 20,
            paddingTop: 4,
            paddingBottom: keyboard ? 5 : clearance,
          }}
        >
          {children}
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

export function Frame({
  id,
  width,
  height,
  background,
  toolbar,
  header,
  scrollResetKey,
  bottomControls,
  onScrollY,
  immersive = false,
  children,
}: {
  id: string;
  width: number;
  height: number;
  background: string;
  onScrollY?: (y: number) => void;
  // Content scrolls under a transparent toolbar and bottom controls, filling the whole screen.
  immersive?: boolean;
  toolbar?: ToolbarProps;
  scrollResetKey?: string;
  header?: React.ReactNode;
  bottomControls?: React.ReactNode;
  children: React.ReactNode;
}) {
  const scrolls = useContext(TabScrolls);
  const { clearance } = useTabLayout();
  const binding = useContext(Interaction);
  const { navigate } = binding;
  const keyboardOpen = useKeyboardOpen(!hasModalComposer(id));
  const window = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [barTop, setBarTop] = useState(0);
  const [barBottom, setBarBottom] = useState(0);
  const scale = Math.min(window.width, 600) / width;
  const all = React.Children.toArray(children);
  const footer = all.find((child) => isValidElement<{ top: number }>(child) && child.type === Footer) as
    | React.ReactElement<{ top: number }>
    | undefined;
  const content = all.filter((child) => child !== footer);
  const layers: ControlLayer[] = [];
  for (const child of content) {
    if (
      !isValidElement<Layer & { to?: string; label?: string; text?: string; typeStyle?: TextStyle }>(
        child,
      )
    )
      continue;
    const { node, box, to, label, text } = child.props;
    if (!box || binding.hidden?.has(node)) continue;
    const role =
      child.type === Link
        ? 'link'
        : child.type === Copy
          ? 'copy'
          : child.type === Surface || child.type === Artwork
            ? 'shape'
            : null;
    if (role)
      layers.push({
        node,
        box,
        role,
        target: to,
        text: label || text,
        align: child.props.typeStyle?.textAlign,
        font: child.props.typeStyle?.fontSize,
      });
  }
  const geometry = controlGeometry(
    layers,
    binding.actions ?? {},
    new Set(Object.keys(binding.fields ?? {})),
  );
  const actions = { ...binding.actions };
  const labels = { ...binding.labels };
  const buttons: Record<string, Box> = {};
  for (const { node, box, content: control } of geometry.backgrounds) {
    if (control.role === 'copy' || control.role === 'link') {
      // The visible label or prototype link owns its whole button and its accessibility focus.
      const previous = buttons[control.node];
      if (!previous || box[2] * box[3] > previous[2] * previous[3]) buttons[control.node] = box;
      continue;
    }
    actions[node] = actions[control.node] || (() => navigate(control.target!, control.node));
    labels[node] = labels[control.node] || tr(control.text || 'Open');
  }
  for (const { plate, copy } of geometry.sharedActions) {
    labels[plate] ??= labels[copy.node] || tr(copy.text || 'Select');
    delete actions[copy.node];
  }
  // Figma can use the same node for a painted layer and its prototype hotspot.
  // Keep the painting and expose the action just once, on the full hotspot.
  const linkActions: Record<string, () => void> = {};
  for (const layer of layers) {
    if (layer.role === 'link' && actions[layer.node]) {
      linkActions[layer.node] = actions[layer.node];
      delete actions[layer.node];
    }
  }
  const logo = id.startsWith('949:');
  const displayed = { ...binding.labels };
  for (const layer of layers) {
    if (layer.role === 'copy' && layer.text && displayed[layer.node] === undefined)
      displayed[layer.node] = tr(layer.text);
  }
  const centered = new Set<string>();
  const texts = logo ? {} : textSlots(layers, width, displayed, centered);
  const offset = logo ? 0 : toolbar ? 116 : 59;
  const bottom = footer?.props.top ?? 818;
  const bodyEnd = height > 852 ? height : bottom;
  const floating = !!footer || badgeDock(id);
  const bottomInset = logo || keyboardOpen ? 0 : floating ? clearance : insets.bottom;
  // Tell UIKit where the floating controls start so it can reveal a focused row
  // above them while content continues to scroll behind the floating dock.
  const dockInset = floating && Platform.OS === 'ios' ? bottomInset : 0;
  const bottomPadding = bottomInset - dockInset;
  return (
    <KeyboardAvoidingView
      enabled={!hasModalComposer(id)}
      testID={'frame-' + id}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={{
        flex: 1,
        backgroundColor: background,
        paddingTop: logo || immersive ? 0 : insets.top,
        alignItems: 'center',
      }}
    >
      {toolbar && immersive ? (
        <View
          style={{ position: 'absolute', top: insets.top, left: 0, right: 0, zIndex: 2, alignItems: 'center' }}
          onLayout={(e) => setBarTop(e.nativeEvent.layout.height)}
        >
          <ScreenHeader {...toolbar} transparent />
        </View>
      ) : (
        toolbar && <ScreenHeader {...toolbar} />
      )}
      {header}
      <ScrollView
        ref={footer ? el => { scrolls[id] = el; } : undefined}
        key={id + (scrollResetKey ?? '')}
        style={
          immersive
            ? { width: width * scale, position: 'absolute', top: 0, bottom: 0 }
            : { width: width * scale, flex: 1 }
        }
        keyboardShouldPersistTaps="handled"
        onScroll={onScrollY ? (e) => onScrollY(e.nativeEvent.contentOffset.y) : undefined}
        scrollEventThrottle={onScrollY ? 16 : undefined}
        showsVerticalScrollIndicator={!!footer}
        contentInset={dockInset ? { bottom: dockInset } : undefined}
        scrollIndicatorInsets={dockInset ? { bottom: dockInset } : undefined}
        contentContainerStyle={{
          // Only absolutely positioned Figma layers need an artificial canvas height.
          minHeight: layers.length || logo ? Math.max(0, (bodyEnd - offset) * scale) + bottomPadding : undefined,
          paddingBottom: bottomPadding + (footer ? 12 : 0) + (immersive ? barBottom : 0),
          paddingTop: immersive ? insets.top + barTop : undefined,
        }}
      >
        <Interaction.Provider value={{ ...binding, actions, linkActions, labels }}>
          <Geometry.Provider
            value={{
              scale,
              fontScale: window.fontScale,
              offset,
              inputs: geometry.inputs,
              texts,
              centered,
              buttons,
              logo,
            }}
          >
            <ContentOrigin.Provider value={offset}>{content}</ContentOrigin.Provider>
          </Geometry.Provider>
        </Interaction.Provider>
      </ScrollView>
      {bottomControls && (
        <View
          onLayout={immersive ? (e) => setBarBottom(e.nativeEvent.layout.height) : undefined}
          style={[
            { width: width * scale, paddingBottom: keyboardOpen ? 0 : insets.bottom },
            immersive && { position: 'absolute', bottom: 0, zIndex: 2 },
          ]}
        >
          {bottomControls}
        </View>
      )}
    </KeyboardAvoidingView>
  );
}
