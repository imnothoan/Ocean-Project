import { SearchHeader, SearchRow } from '../ScreenHeader';
import { tr } from '../../../i18n/messages';
import { Keyboard, Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { Frame } from '../components';
import { FlowSection, useLiveData } from '../live';
const asset = {
  back: require('../../../../assets/figma/mobile/facd0.svg'),
  clock: require('../../../../assets/figma/mobile/6606a.svg'),
  folder: require('../../../../assets/figma/mobile/4ebca.svg'),
  dot: require('../../../../assets/figma/mobile/329fa.svg'),
};
// Figma Q - 3 "Browse Categories": each card is a 47px circle, two of them with a glyph on top.
const categories = [
  { tag: 'Plastic', label: 'Beach litter & ghost nets', circle: require('../../../../assets/figma/mobile/94e8b.svg') },
  { tag: 'Oil', label: 'Oil spills & chemicals', circle: require('../../../../assets/figma/mobile/1646f.svg') },
  {
    tag: 'Coral', label: 'Coral & seagrass', circle: require('../../../../assets/figma/mobile/d2390.svg'),
    glyph: require('../../../../assets/figma/mobile/efc8f.svg'), glyphSize: 20,
  },
  {
    tag: 'wildlife', label: 'Marine wildlife rescue', circle: require('../../../../assets/figma/mobile/ff414.svg'),
    glyph: require('../../../../assets/figma/mobile/dc271.svg'), glyphSize: 24,
  },
  { tag: 'Cleanup', label: 'Cleanup events', circle: require('../../../../assets/figma/mobile/bc04f.svg') },
];
const rows = [categories.slice(0, 2), categories.slice(2, 4), categories.slice(4)];
export function Q3Screen() {
  const { c } = useLiveData(),
    v = c.values;
  const recent: string[] = JSON.parse(v.recentSearch || '[]');
  function submit(query: string) {
    const input = query.trim();
    Keyboard.dismiss();
    c.setValue('mapSearch', input);
    c.setValue('mapQuery', input);
    c.setValue('listStatus', '');
    if (input)
      c.setValue(
        'recentSearch',
        JSON.stringify([input, ...recent.filter((s) => s !== input)].slice(0, 5)),
      );
    c.go('403:2866');
  }
  return (
    <Frame id="292:3681" width={393} height={852} background="#fff"
      header={<SearchHeader>
        <View style={s.bar}>
          <Pressable testID="292:3683" accessibilityRole="button" accessibilityLabel={tr('Back')}
            onPress={() => { Keyboard.dismiss(); c.back(); }} style={({ pressed }) => pressed && s.pressed}>
            <Image source={asset.back} contentFit="contain" style={{ width: 43, height: 43 }} />
          </Pressable>
          <View style={{ flex: 1 }}>
            <SearchRow id="292:3688" label={tr('Search locations or activities')}
              placeholder={tr('Search locations or activities…')} value={v.mapQuery} change={q => c.setValue('mapQuery', q)}
              submit={() => submit(v.mapQuery || '')} />
          </View>
        </View>
      </SearchHeader>}>
      <FlowSection top={67} padding={22}>
        {recent.length > 0 && (
          <View testID="383:1187" style={s.section}>
            <View style={s.titleRow}>
              <View style={s.titleIcon}>
                <Image source={asset.clock} contentFit="contain" style={{ width: 22, height: 22 }} />
              </View>
              <Text accessibilityRole="header" style={[s.title, { flex: 1 }]}>{tr('Recent searches')}</Text>
              <Pressable testID="292:3697" accessibilityRole="button" hitSlop={10}
                onPress={() => c.setValue('recentSearch', '[]')}>
                <Text style={s.clear}>{tr('Clear all')}</Text>
              </Pressable>
            </View>
            <View style={s.recentList}>
              {recent.map((q) => (
                <Pressable key={q} accessibilityRole="button" onPress={() => submit(q)}
                  style={({ pressed }) => [s.recentRow, pressed && s.pressedText]}>
                  <Image source={asset.dot} contentFit="contain" style={s.dot} />
                  <Text numberOfLines={1} style={s.recent}>{q}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        )}
        <View testID="383:1177" style={[s.section, recent.length > 0 && { marginTop: 28 }]}>
          <View style={s.titleRow}>
            <View style={s.titleIcon}>
              <Image source={asset.folder} contentFit="contain" style={{ width: 20, height: 19 }} />
            </View>
            <Text accessibilityRole="header" style={s.title}>{tr('Browse categories')}</Text>
          </View>
          <View style={s.grid}>
            {rows.map((row, i) => (
              <View key={i} style={s.gridRow}>
                {row.map(({ tag, label, circle, glyph, glyphSize }) => (
                  <Pressable key={tag} accessibilityRole="button" onPress={() => submit(tag)}
                    style={({ pressed }) => [s.card, pressed && s.pressed]}>
                    <View style={s.circle}>
                      <Image source={circle} contentFit="contain" style={StyleSheet.absoluteFill} />
                      {glyph && (
                        <Image source={glyph} contentFit="contain" style={{ width: glyphSize, height: glyphSize }} />
                      )}
                    </View>
                    <Text style={s.cardLabel}>{tr(label)}</Text>
                  </Pressable>
                ))}
                {row.length === 1 && <View style={[s.card, s.spacer]} />}
              </View>
            ))}
          </View>
        </View>
      </FlowSection>
    </Frame>
  );
}
const ink = '#2b2b2b';
const s = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  pressed: { opacity: 0.7 },
  pressedText: { opacity: 0.6 },
  section: { gap: 7 },
  titleRow: { flexDirection: 'row', alignItems: 'center' },
  titleIcon: { width: 35, alignItems: 'flex-start', justifyContent: 'center' },
  title: { fontFamily: 'AfacadFlux_700Bold', fontSize: 19, lineHeight: 22.8, color: ink },
  clear: {
    fontFamily: 'AfacadFlux_400Regular', fontSize: 14, lineHeight: 22.8, color: ink,
    textDecorationLine: 'underline',
  },
  recentList: { gap: 2 },
  recentRow: { flexDirection: 'row', alignItems: 'center', minHeight: 23 },
  dot: { width: 6, height: 6, marginLeft: 10, marginRight: 19 },
  recent: { flex: 1, fontFamily: 'AfacadFlux_400Regular', fontSize: 16, lineHeight: 22.8, color: ink },
  grid: { gap: 14, marginTop: 7 },
  gridRow: { flexDirection: 'row', gap: 14 },
  card: {
    flex: 1,
    minHeight: 69,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 16,
    borderWidth: 0.5,
    borderColor: '#cce7ee',
    backgroundColor: '#f8fafc',
  },
  // Same padding and border as a card, so a lone last card keeps the column width.
  spacer: { borderColor: 'transparent', backgroundColor: 'transparent' },
  circle: { width: 47, height: 47, alignItems: 'center', justifyContent: 'center' },
  cardLabel: { flex: 1, fontFamily: 'AfacadFlux_400Regular', fontSize: 14, lineHeight: 16, color: ink },
});
