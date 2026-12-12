import { SearchHeader, SearchRow } from '../ScreenHeader';
import { tr } from '../../../i18n/messages';
import { Keyboard, Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { Frame } from '../components';
import { FlowSection, SmallButton, styles, useLiveData } from '../live';
import { visibleMapItems } from '../mapResults';
const categories = [
  ['Plastic', 'Beach litter & ghost nets', require('../../../../assets/figma/mobile/94e8b.svg')],
  ['Oil', 'Oil spills & chemicals', require('../../../../assets/figma/mobile/d2390.svg')],
  ['Coral', 'Coral & seagrass', require('../../../../assets/figma/mobile/7e21b.svg')],
  ['wildlife', 'Marine wildlife', require('../../../../assets/figma/mobile/dc271.svg')],
  ['Cleanup', 'Cleanup events', require('../../../../assets/figma/mobile/bc04f.svg')],
] as const;
export function Q3Screen() {
  const { c, data } = useLiveData(),
    v = c.values;
  const recent: string[] = JSON.parse(v.recentSearch || '[]');
  const observed = visibleMapItems(data, {});
  const places = [
    ...new Set(
      observed.filter((r) => r.kind !== 'observation' || r.pinType === 'pollution').map((r) => r.title),
    ),
  ].slice(0, 3);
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
    <Frame toolbar={{ title: 'Search map' }} id="292:3681" width={393} height={852} background="#fff"
      header={<SearchHeader><SearchRow id="292:3688" label={tr('Search locations or activities')}
        placeholder={tr('Search locations or activities…')} value={v.mapQuery} change={q => c.setValue('mapQuery',q)}
        submit={()=>submit(v.mapQuery || '')} /></SearchHeader>}>
      <FlowSection top={120}>
        <View style={s.row}>
          <Text style={[styles.heading, { flex: 1 }]}>{tr('Recent searches')}</Text>
          {recent.length > 0 && (
            <SmallButton label={tr('Clear all')} onPress={() => c.setValue('recentSearch', '[]')} />
          )}
        </View>
        <View style={styles.actions}>
          {recent.map((q) => (
            <SmallButton key={q} label={q} onPress={() => submit(q)} />
          ))}
        </View>
        {!recent.length && <Text style={styles.body}>{tr('Your recent searches appear here.')}</Text>}
        {places.length > 0 && (
          <>
            <Text style={styles.heading}>{tr('On the map')}</Text>
            <View style={styles.actions}>
              {places.map((q) => (
                <SmallButton key={q} label={q} onPress={() => submit(q)} />
              ))}
            </View>
          </>
        )}
        <Text style={styles.heading}>{tr('Browse categories')}</Text>
        <View style={s.cards}>
          {categories.map(([tag, label, icon]) => (
            <Pressable key={tag} accessibilityRole="button" onPress={() => submit(tag)} style={s.card}>
              <Image source={icon} contentFit="contain" style={{ width: 36, height: 36 }} />
              <Text style={[styles.body, { flex: 1 }]}>{tr(label)}</Text>
            </Pressable>
          ))}
        </View>
      </FlowSection>
    </Frame>
  );
}
const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  cards: { flexDirection: 'row', gap: 7, flexWrap: 'wrap' },
  card: {
    flexBasis: '47%',
    flexGrow: 1,
    minHeight: 70,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderColor: '#d1e7ef',
    borderWidth: 1,
    borderRadius: 13,
    backgroundColor: '#f6fafb',
    padding: 8,
  },
});
