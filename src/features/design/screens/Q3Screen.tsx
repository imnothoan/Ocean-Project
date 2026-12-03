import { tr } from '../../../i18n/messages';
import { Keyboard, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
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
    <Frame id="292:3681" width={393} height={852} background="#fff">
      <FlowSection top={65}>
        <View style={s.row}>
          <SmallButton label={tr('Back')} onPress={c.back} />
          <TextInput
            accessibilityLabel={tr('Search locations or activities')}
            testID="292:3688"
            placeholder={tr('Search locations or activities…')}
            returnKeyType="search"
            value={v.mapQuery || ''}
            onChangeText={(q) => c.setValue('mapQuery', q)}
            onSubmitEditing={() => submit(v.mapQuery || '')}
            style={s.search}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={tr('Search')}
            style={s.icon}
            onPress={() => submit(v.mapQuery || '')}
          >
            <Image
              source={require('../../../../assets/figma/mobile/02e4c.svg')}
              style={{ width: 21, height: 21 }}
            />
          </Pressable>
        </View>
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
  search: {
    flex: 1,
    paddingHorizontal: 12,
    minHeight: 44,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#beced2',
    fontFamily: 'AfacadFlux_400Regular',
    fontSize: 16,
  },
  icon: { width: 40, height: 44, alignItems: 'center', justifyContent: 'center' },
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
