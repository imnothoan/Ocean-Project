import { memo, useRef, useState, type ComponentRef } from 'react';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Linking, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { colors } from '../../theme/tokens';
import { tr } from '../../i18n/messages';
import { useLiveData } from './live';
import { initials } from './communityView';
import { albumCard, storage } from '../../lib/storage';

const paths = {
  reply: 'M4 4v5a6 6 0 0 0 6 6h10m-5-5 5 5-5 5',
  link: 'M9 15l6-6M10 6l1.6-1.6a5.65 5.65 0 0 1 8 8L18 14M14 18l-1.6 1.6a5.65 5.65 0 0 1-8-8L6 10',
  copy: 'M15 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2m4-6h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-8a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2Z',
  repost: 'M3 9l4-4 4 4M7 5v11a2 2 0 0 0 2 2h3m9-3-4 4-4-4m4 4V8a2 2 0 0 0-2-2h-3',
  clock: 'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0Zm-9.5-5.5V12l4 2.5',
  bookmark: 'M5 4a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v17l-7-5-7 5Z',
  leaf: 'M4 19C-1 5 10 3 22 2c0 13-5 22-16 16M2 23c1-5 6-10 13-14',
  drop: 'M12 2C10 6 5 11 5 15a7 7 0 0 0 14 0c0-4-5-9-7-13z',
  sort: 'M3 3v5h5M3 8c2-4 4-6 9-6M21 3h-5v5M16 3q6 3 6 9M21 21v-5h-5M21 16q-3 6-9 6M3 21h5v-5M8 21q-6-3-6-9',
  image:
    'M5 4h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2ZM3 17l5-5 4 4 4-4 5 5M16.5 8.5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0Z',
  more: 'M4 12a1 1 0 1 0 2 0 1 1 0 1 0-2 0M11 12a1 1 0 1 0 2 0 1 1 0 1 0-2 0M18 12a1 1 0 1 0 2 0 1 1 0 1 0-2 0',
  like: 'M12 21S2 15 2 8.6A5.4 5.4 0 0 1 12 5.7 5.4 5.4 0 0 1 22 8.6C22 15 12 21 12 21Z',
  chat: 'M12 3C6.4 3 2.5 6.7 2.5 11.5c0 2.2.8 4.1 2.3 5.6L3.5 21l5.1-1.6c1.1.4 2.3.6 3.4.6 5.7 0 9.5-3.6 9.5-8.5S17.7 3 12 3Z',
  share: 'M12 16V3m-5 5 5-5 5 5M5 12H4v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8h-1',
  arrow: 'M9 5l7 7-7 7',
  back: 'M15 5l-7 7 7 7',
  send: 'M3 4l18 8-18 8 3-8-3-8ZM6 12h15',
  close: 'M6 6l12 12M18 6 6 18',
  flag: 'M5 21V4c5-5 10 4 15-1v11c-5 5-10-4-15 1',
  edit: 'M4 16 16 4a3 3 0 0 1 4 4L8 20l-5 1 1-5ZM14 6l4 4',
  trash: 'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7',
  check: 'M4 12l5 5L20 6',
  people:
    'M15 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM3 21v-1c0-7 16-7 16 0v1M18 5a4 4 0 0 1 0 7m1.5 3.5a4 4 0 0 1 3 4',
  pin: 'M12 22S4 14 4 9a8 8 0 1 1 16 0c0 5-8 13-8 13ZM15 9a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  camera: 'M3 7h5l1.5-3h5L16 7h5v13H3V7ZM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0Z',
  plus: 'M4 12h16M12 4v16',
};
export type SymbolName = keyof typeof paths;
export function Mark({
  name,
  size = 22,
  color = colors.ink,
  fill = false,
}: {
  name: SymbolName;
  size?: number;
  color?: string;
  fill?: boolean;
}) {
  return (
    <Svg accessible={false} width={size} height={size} viewBox="0 0 24 24">
      <Path
        d={paths[name]}
        fill={fill ? color : 'none'}
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
export function Avatar({
  name,
  size = 38,
  userId,
  portrait,
}: {
  portrait?: string | null;
  name: string;
  size?: number;
  userId?: string | null;
}) {
  const { c, data } = useLiveData();
  const [failed, setFailed] = useState('');
  const frame = { width: size, height: size, borderRadius: size / 2 };
  const uri = userId && c.user?.id === userId && data.avatarUrl
    ? data.avatarUrl
    : portrait ? postUrl(portrait) : '';
  if (uri && failed !== uri)
    return (
      <Image
        accessible={false}
        source={{ uri }}
        cachePolicy={portrait ? 'memory-disk' : 'memory'}
        contentFit="cover"
        style={frame}
        onError={() => setFailed(uri)}
      />
    );
  return (
    <View accessible={false} style={[k.initial, frame]}>
      <Text
        maxFontSizeMultiplier={1.2}
        style={[k.strong, { color: colors.primary, fontSize: Math.max(14, size * 0.37) }]}
      >
        {initials(name)}
      </Text>
    </View>
  );
}

// Demo images are hosted on Supabase. Keep the source, author and license
// accessible without adding the full photo catalogue to the app bundle.
const creditPage =
  'https://github.com/imnothoan/Ocean-Project/blob/main/frontend/assets/community/PHOTO_CREDITS.md#classroom-photographs';

export function DemoPhotoCredits() {
  const { c } = useLiveData();
  return (
    <Pressable
      accessibilityRole="link"
      style={{ minHeight: 44, justifyContent: 'center' }}
      onPress={() => c.run(() => Linking.openURL(creditPage))}
    >
      <Text style={k.link}>{tr('Photo credits')} ↗</Text>
    </Pressable>
  );
}

export function Primary({
  id,
  label,
  press,
  disabled = false,
  danger = false,
}: {
  id?: string;
  label: string;
  press: () => void;
  disabled?: boolean;
  danger?: boolean;
}) {
  return (
    <Pressable
      testID={id}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={press}
      style={({ pressed }) => [
        k.primary,
        {
          backgroundColor: disabled
            ? colors.sky
            : danger
              ? '#B42C3F'
              : pressed
                ? colors.aquaPressed
                : colors.aqua,
        },
      ]}
    >
      {({ pressed }) => (
        <Text
          style={[
            k.cta,
            !disabled && (danger ? { color: colors.white } : pressed && { color: '#000' }),
          ]}
        >
          {label}
        </Text>
      )}
    </Pressable>
  );
}
export function Option({
  icon,
  label,
  press,
  danger = false,
  id,
}: {
  icon: SymbolName;
  label: string;
  press: () => void;
  danger?: boolean;
  id?: string;
}) {
  const color = danger ? '#B42C3F' : colors.navy;
  return (
    <Pressable
      testID={id}
      accessibilityRole="button"
      onPress={press}
      style={({ pressed }) => [k.row, k.option, pressed && k.press]}
    >
      <Mark name={icon} color={color} />
      <Text style={[k.strong, k.grow, { color }]}>{label}</Text>
    </Pressable>
  );
}
export function postUrl(path: string) {
  return storage.from('community-photos').getPublicUrl(path).data.publicUrl;
}
export function postPreview(path: string) {
  return albumCard(postUrl(path));
}
type AlbumSource = string | number;
function Photo({ uri, full = false }: { uri: AlbumSource; full?: boolean }) {
  const [error, setError] = useState(false);
  return error ? (
    <Pressable
      accessibilityRole="button"
      style={[StyleSheet.absoluteFill, k.center]}
      onPress={() => setError(false)}
    >
      <Text style={[k.link, full && { color: colors.sky }]}>{tr('Retry photo')}</Text>
    </Pressable>
  ) : (
    <Image
      source={typeof uri === 'string' ? { uri: full ? uri : albumCard(uri) } : uri}
      contentFit={full ? 'contain' : 'cover'}
      accessibilityLabel={tr('Post photo')}
      style={StyleSheet.absoluteFill}
      onError={() => setError(true)}
    />
  );
}
function Viewer({ uris, start, close }: { uris: AlbumSource[]; start: number; close: () => void }) {
  const insets = useSafeAreaInsets();
  const [width, setWidth] = useState(0);
  const [page, go] = useState(start);
  const pages = useRef<ComponentRef<typeof ScrollView>>(null);
  return (
    <Modal visible animationType="fade" onRequestClose={close} presentationStyle="fullScreen">
      <View
        testID="photo-viewer"
        accessibilityViewIsModal
        style={{
          flex: 1,
          backgroundColor: colors.navy,
          paddingTop: insets.top + 6,
          paddingBottom: insets.bottom + 6,
        }}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      >
        <View style={[k.row, { paddingHorizontal: 16, justifyContent: 'space-between' }]}>
          <Text accessibilityLiveRegion="polite" style={[k.strong, { color: 'white' }]}>
            {page + 1} / {uris.length}
          </Text>
          <Pressable
            testID="close-viewer"
            accessibilityRole="button"
            accessibilityLabel={tr('Close')}
            onPress={close}
            style={k.action}
          >
            <Mark name="close" color="white" size={28} />
          </Pressable>
        </View>
        {!!width && (
          <ScrollView
            horizontal
            pagingEnabled
            key={width}
            style={{ flex: 1 }}
            showsHorizontalScrollIndicator={false}
            ref={pages}
            onContentSizeChange={() => pages.current?.scrollTo({ x: page * width, animated: false })}
            scrollEventThrottle={60}
            onScroll={(e) =>
              go(
                Math.max(
                  0,
                  Math.min(uris.length - 1, Math.round(e.nativeEvent.contentOffset.x / width)),
                ),
              )
            }
          >
            {uris.map((uri, i) => (
              <View key={i} style={{ width }}>
                <Photo uri={uri} full />
              </View>
            ))}
          </ScrollView>
        )}
      </View>
    </Modal>
  );
}

export const Album = memo(function Album({ uris, remove }: { uris: AlbumSource[]; remove?: (i: number) => void }) {
  const [w, measure] = useState(0);
  const [active, show] = useState<number | null>(null);
  if (!uris.length) return null;
  const single = uris.length === 1 && !remove;
  const width = uris.length > 1 ? Math.max(1, w - 30) : w;
  const height = Math.max(1, width / (remove ? 1.43 : 1.55));
  return (
    <View
      style={single ? { width: '100%', aspectRatio: 1.55 } : { width: '100%', height: w ? height : 190 }}
      testID="post-album"
      onLayout={single ? undefined : (e) => measure(e.nativeEvent.layout.width)}
    >
      {single ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={tr('View photo {number}', { number: 1 })}
          onPress={() => show(0)}
          style={[k.album, StyleSheet.absoluteFill]}
        >
          <Photo key={uris[0]} uri={uris[0]} />
        </Pressable>
      ) : (
        !!w && (
          <ScrollView
            horizontal
            key={w + '-' + uris.length}
            snapToInterval={width + 8}
            decelerationRate="fast"
            showsHorizontalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ gap: 8, paddingRight: w - width }}
          >
            {uris.map((uri, i) => (
              <View key={i + String(uri).slice(-20)} style={[k.album, { width, height }]}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={tr('View photo {number}', { number: i + 1 })}
                  onPress={() => show(i)}
                  style={StyleSheet.absoluteFill}
                >
                  <Photo uri={uri} />
                </Pressable>
                {uris.length > 1 && (
                  <View pointerEvents="none" style={k.count}>
                    <Text style={k.countLabel}>
                      {i + 1} / {uris.length}
                    </Text>
                  </View>
                )}
                {remove && (
                  <Pressable
                    accessibilityLabel={tr('Remove selected photo')}
                    accessibilityRole="button"
                    style={[k.remove, k.center]}
                    onPress={() => remove(i)}
                  >
                    <Mark name="close" color={colors.ink} />
                  </Pressable>
                )}
              </View>
            ))}
          </ScrollView>
        )
      )}
      {active !== null && active < uris.length && (
        <Viewer uris={uris} start={active} close={() => show(null)} />
      )}
    </View>
  );
});
export const k = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  grow: { flex: 1, minWidth: 0 },
  center: { alignItems: 'center', justifyContent: 'center' },
  strong: { fontFamily: 'AfacadFlux_700Bold', fontSize: 18, lineHeight: 22, color: colors.navy },
  text: { fontFamily: 'AfacadFlux_400Regular', fontSize: 17, lineHeight: 23, color: colors.navy },
  meta: { fontFamily: 'AfacadFlux_400Regular', fontSize: 15, lineHeight: 19, color: colors.ink },
  link: { fontFamily: 'AfacadFlux_600SemiBold', fontSize: 16, lineHeight: 21, color: colors.primary },
  action: { minHeight: 44, minWidth: 44, justifyContent: 'center', alignItems: 'center' },
  option: { minHeight: 54, paddingVertical: 8, gap: 14 },
  press: { backgroundColor: '#F0F7F9' },
  primary: {
    minHeight: 48,
    borderRadius: 28,
    paddingVertical: 8,
    paddingHorizontal: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cta: {
    textAlign: 'center',
    fontFamily: 'AfacadFlux_600SemiBold',
    fontSize: 20,
    lineHeight: 32,
    color: colors.navy,
  },
  initial: { alignItems: 'center', justifyContent: 'center', backgroundColor: '#DDF4F6' },
  album: {
    borderRadius: 17,
    overflow: 'hidden',
    backgroundColor: '#EAF3F5',
  },
  count: {
    position: 'absolute',
    top: 12,
    left: 12,
    borderRadius: 14,
    paddingVertical: 4,
    paddingHorizontal: 10,
    backgroundColor: 'rgba(9,23,39,0.74)',
  },
  countLabel: { color: 'white', fontFamily: 'AfacadFlux_600SemiBold', fontSize: 15 },
  remove: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'white',
  },
  error: { fontFamily: 'AfacadFlux_500Medium', fontSize: 16, color: '#A22B37' },
  input: {
    minHeight: 48,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderRadius: 12,
    borderColor: '#BDCFDA',
    fontSize: 17,
    color: colors.navy,
    fontFamily: 'AfacadFlux_400Regular',
  },
  line: { borderBottomWidth: 1, borderBottomColor: colors.line },
});
