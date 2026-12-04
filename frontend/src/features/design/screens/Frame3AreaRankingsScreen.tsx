import { tr } from '../../../i18n/messages';
import { useState } from 'react';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { AreaList } from '../Impact';
import { Artwork, Copy, Frame, Link, Surface } from '../components';
import { FlowSection, useLiveData } from '../live';

// Figma 311:579 · Frame 3 - Area Rankings
export function Frame3AreaRankingsScreen() {
  const { c } = useLiveData();
  const [filterOpen, setFilterOpen] = useState(false);
  const sort = c.values.areaSort || 'reports';
  const filter = c.values.areaFilter || 'All locations';
  return (
    <Frame id="311:579" width={393} height={887.77} background="#fff">
      <Surface node="311:691" box={[119, 69, 155, 43]} fill={'#a5e0f2'} radius={20} />
      <Artwork
        node="311:692"
        box={[23, 69, 43, 43]}
        source={require('../../../../assets/figma/mobile/9e88c.svg')}
      />
      <Copy
        node="311:695"
        box={[140, 77, 114, 26]}
        text={'Area Rankings'}
        typeStyle={{
          fontFamily: 'AfacadFlux_600SemiBold',
          fontSize: 20,
          lineHeight: 25.4,
          color: '#3f596b',
          textAlign: 'left',
        }}
      />
      <Link node="311:692" box={[23, 69, 43, 43]} to="back" label="Back" />
      <FlowSection top={137}>
        <View style={s.segment}>
          {(
            [
              ['reports', 'Most reports', '311:583'],
              ['recovered', 'Waste collected', '311:584'],
            ] as const
          ).map(([key, name, node]) => (
            <Pressable
              key={key}
              testID={node}
              accessibilityRole="tab"
              accessibilityState={{ selected: sort === key }}
                aria-selected={sort === key}
              onPress={() => c.setValue('areaSort', key)}
              style={[s.tab, sort === key && s.active]}
            >
              <Text style={[s.tabText, sort === key && s.white]}>{tr(name)}</Text>
            </Pressable>
          ))}
        </View>
        <View style={s.row}>
          <View style={s.search}>
            <Image
              accessible={false}
              source={require('../../../../assets/figma/mobile/cce71.svg')}
              style={s.icon}
            />
            <TextInput
              testID="311:688"
              accessibilityLabel={tr('Search coastlines')}
              placeholder={tr('Search coastlines')}
              placeholderTextColor="#597381"
              value={c.values.areaQuery || ''}
              onChangeText={(v) => c.setValue('areaQuery', v)}
              style={s.input}
            />
          </View>
          <Pressable
            testID="311:684"
            accessibilityRole="button"
            accessibilityLabel={tr('Filter coastlines')}
            accessibilityState={{ expanded: filterOpen }}
            aria-expanded={filterOpen}
            onPress={() => setFilterOpen(true)}
            style={[s.filter, filter !== 'All locations' && s.tint]}
          >
            <Text style={s.body}>{tr('Filter')}</Text>
            <Image
              accessible={false}
              source={require('../../../../assets/figma/mobile/9d6eb.svg')}
              style={s.icon}
            />
          </Pressable>
        </View>
        <AreaList filterOpen={filterOpen} close={() => setFilterOpen(false)} />
      </FlowSection>
    </Frame>
  );
}
const s = StyleSheet.create({
  segment: { flexDirection: 'row', padding: 3, backgroundColor: '#edfbff', borderRadius: 25 },
  tab: {
    flex: 1,
    minHeight: 40,
    padding: 6,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  active: { backgroundColor: '#0186a8' },
  white: { color: '#fff' },
  tabText: { fontFamily: 'AfacadFlux_700Bold', fontSize: 18, color: '#3f596b', textAlign: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  search: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#c9d5de',
  },
  input: {
    flex: 1,
    minHeight: 44,
    paddingVertical: 6,
    fontSize: 16,
    fontFamily: 'AfacadFlux_400Regular',
    color: '#213e51',
  },
  icon: { width: 16, height: 16 },
  filter: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    borderRadius: 20,
  },
  body: { color: '#3f596b', fontSize: 15, fontFamily: 'AfacadFlux_500Medium' },
  tint: { backgroundColor: '#a5e0f2' },
});
