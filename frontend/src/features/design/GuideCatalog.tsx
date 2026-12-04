import { tr } from '../../i18n/messages';
import { Fragment } from 'react';
import {
  Keyboard,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { Image } from 'expo-image';
import Svg, { Path } from 'react-native-svg';
import { matchesGuide, useGuides, type Entry, type Kind } from './useGuides';
import { DetailPage } from './DetailPage';
import { SmallButton, styles, useLiveData } from './live';

type Art = {
  icon?: number;
  path?: string;
  photo?: number;
  color?: string;
  credit?: string;
  original?: string;
};
const art: Record<string, Art> = {
  paper: {
    icon: require('../../../assets/figma/mobile/e7df7.svg'),
    color: '#1899dd',
  },
  pet: {
    icon: require('../../../assets/figma/mobile/b5201.svg'),
    color: '#fec32d',
  },
  glass: {
    icon: require('../../../assets/figma/mobile/35035.svg'),
    color: '#3ab347',
  },
  metal: {
    icon: require('../../../assets/figma/mobile/d7927.svg'),
    color: '#e12e33',
  },
  organic: {
    icon: require('../../../assets/figma/mobile/dec51.svg'),
    color: '#5b3a1a',
  },
  batteries: {
    icon: require('../../../assets/figma/mobile/20c3e.svg'),
    color: '#70787f',
  },
  'green-turtle': { photo: require('../../../assets/figma/mobile/88448.jpg') },
  jellyfish: { photo: require('../../../assets/community/jellyfish.jpg') },
  'blue-whale': {
    photo: require('../../../assets/community/blue-whale.jpg'),
    credit: 'NOAA Fisheries · Public domain',
    original: 'https://commons.wikimedia.org/wiki/File:Blue_Whale_001_noaa_body_color.jpg',
  },
  'crested-tern': {
    photo: require('../../../assets/community/crested-tern.jpg'),
    credit: 'Noodle snacks · CC BY-SA 3.0',
    original: 'https://commons.wikimedia.org/wiki/File:Crested_Tern_Tasmania.jpg',
  },
  douc: {
    photo: require('../../../assets/community/douc.jpg'),
    credit: 'Charles J. Sharp · CC BY-SA 4.0',
    original:
      'https://commons.wikimedia.org/wiki/File:Red-shanked_douc_langur_(Pygathrix_nemaeus)_female_Son_Tra.jpg',
  },
  'water-bottle': {
    icon: require('../../../assets/figma/mobile/8c399.svg'),
    color: '#fec32d',
  },
  compost: {
    icon: require('../../../assets/figma/mobile/f15be.svg'),
    color: '#76d0c1',
  },
  water: {
    path: 'M12 2C10 6 5 11 5 15a7 7 0 0 0 14 0c0-4-5-9-7-13z M9 15a3 3 0 0 0 3 3',
    color: '#2399b0',
  },
  bags: {
    path: 'M5 8h14l1 13H4L5 8z M8 9V7a4 4 0 0 1 8 0v2',
    color: '#a66b48',
  },
  travel: {
    path: 'M5 6h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z M9 6V3h6v3 M7 7v12 M17 7v12',
    color: '#658ca8',
  },
};
const titles: Record<Kind, string> = {
  waste: 'Waste sorting',
  species: 'Species library',
  tips: 'Green living tips',
};
const defaultFilters: Record<Kind, string[]> = {
  waste: [],
  species: ['Marine', 'Birds', 'Mammals', 'Forest'],
  tips: ['Home', 'Food', 'Travel', 'Shopping'],
};
export function GuideThumbnail({ slug, compact }: { slug: string; compact: boolean }) {
  const item = art[slug];
  if (item?.photo)
    return <Image source={item.photo} contentFit="cover" style={s.photo} accessible={false} />;
  return (
    <View style={[compact ? s.circle : s.iconTile, { backgroundColor: item?.color ?? '#e3f5f8' }]}>
      {item?.path ? (
        <Svg width={28} height={28} viewBox="0 0 24 24" accessible={false}>
          <Path
            d={item.path}
            fill="none"
            stroke="#fff"
            strokeWidth={1.8}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        </Svg>
      ) : (
        <Image
          source={item?.icon ?? require('../../../assets/figma/mobile/6262d.svg')}
          contentFit="contain"
          style={s.glyph}
          accessible={false}
        />
      )}
    </View>
  );
}
function EntryCard({
  entry,
  grid,
  expanded,
  onPress,
}: {
  entry: Entry;
  grid: boolean;
  expanded: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={entry.title}
      accessibilityState={entry.frame_id ? undefined : { expanded }}
      aria-expanded={entry.frame_id ? undefined : expanded}
      testID={'guide-' + entry.slug}
      onPress={onPress}
      style={({ pressed }) => [
        s.card,
        grid ? s.gridCard : s.listCard,
        expanded && s.activeBorder,
        pressed && s.pressed,
      ]}
    >
      <GuideThumbnail slug={entry.slug} compact={grid} />
      <View style={s.cardText}>
        {!grid && (
          <Text style={s.meta}>{entry.categories.map((category) => tr(category)).join(' · ')}</Text>
        )}
        <Text style={styles.title}>{entry.title}</Text>
        <Text style={styles.body}>{entry.summary}</Text>
      </View>
      {!grid && (
        <Image
          source={require('../../../assets/figma/mobile/6262d.svg')}
          style={[s.arrow, expanded && s.openArrow]}
          accessible={false}
        />
      )}
    </Pressable>
  );
}
function EntryDetails({ entry }: { entry: Entry }) {
  const { c } = useLiveData();
  const image = art[entry.slug];
  return (
    <View style={s.detail} testID={'details-' + entry.slug}>
      <Text style={styles.title}>{entry.title}</Text>
      <Text style={styles.body}>{entry.detail}</Text>
      <SmallButton
        label={tr('Source · {source_name}', { source_name: entry.source_name })}
        onPress={() => c.run(() => Linking.openURL(entry.source_url))}
      />
      {image?.original && (
        <SmallButton
          label={tr('Photo · {credit}', { credit: image.credit ?? '' })}
          onPress={() => c.run(() => Linking.openURL(image.original!))}
        />
      )}
    </View>
  );
}
export function GuideCatalog({ kind }: { kind: Kind }) {
  const { c } = useLiveData();
  const { width, fontScale } = useWindowDimensions();
  const { rows, error, loading, retry } = useGuides(kind);
  const expanded = c.values[kind + ':expanded'] || '';
  const setExpanded = (slug: string) => c.setValue(kind + ':expanded', slug);
  const query = c.values[kind + ':search'] || '';
  const category = c.values[kind + ':category'] || 'All';
  const entries = rows.filter(
    (entry) => (category === 'All' || entry.categories.includes(category)) && matchesGuide(query, entry),
  );
  const filters = [
    ...new Set([...defaultFilters[kind], ...rows.flatMap((entry) => entry.categories)]),
  ];
  const featured =
    kind === 'waste' || query.trim() || category !== 'All'
      ? undefined
      : rows.find((entry) => entry.slug === (kind === 'species' ? 'green-turtle' : 'water-bottle'));
  const columns = kind === 'waste' && width / fontScale >= 310 ? 2 : 1;
  const rowsOfCards: Entry[][] = [];
  for (let i = 0; i < entries.length; i += columns) rowsOfCards.push(entries.slice(i, i + columns));
  function open(entry: Entry) {
    Keyboard.dismiss();
    if (entry.frame_id) c.go(entry.frame_id);
    else setExpanded(expanded === entry.slug ? '' : entry.slug);
  }
  function selectCategory(name: string) {
    setExpanded('');
    c.setValue(kind + ':category', name);
  }
  const searchLabel =
    kind === 'waste'
      ? 'Search an item'
      : kind === 'species'
        ? 'Search species or habitat'
        : 'Search tips';
  return (
    <DetailPage title={tr(titles[kind])}>
      {(kind !== 'tips' || !!query) && (
        <View style={s.search}>
          <Image
            source={require('../../../assets/figma/mobile/7e0fa.svg')}
            style={s.searchIcon}
            accessible={false}
          />
          <TextInput
            accessibilityLabel={tr(searchLabel)}
            placeholder={tr(searchLabel)}
            value={query}
            returnKeyType="search"
            placeholderTextColor="#576d7a"
            style={s.input}
            onChangeText={(value) => {
              setExpanded('');
              c.setValue(kind + ':search', value);
            }}
            onSubmitEditing={() => Keyboard.dismiss()}
          />
          {!!query && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={tr('Clear search')}
              style={s.clear}
              onPress={() => {
                setExpanded('');
                c.setValue(kind + ':search', '');
              }}
            >
              <Text style={s.link}>{tr('Clear')}</Text>
            </Pressable>
          )}
        </View>
      )}
      {kind !== 'waste' && (
        <View style={s.chips}>
          {['All', ...filters].map((name) => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={tr(name)}
              key={name}
              accessibilityState={{ selected: category === name }}
              aria-selected={category === name}
              onPress={() => selectCategory(name)}
              style={[s.chip, category === name && s.selectedChip]}
            >
              <Text style={[s.link, category === name && s.selectedLabel]}>{tr(name)}</Text>
            </Pressable>
          ))}
        </View>
      )}
      {featured && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={tr('Featured · {title}', { title: featured.title })}
          onPress={() => open(featured)}
          style={s.feature}
        >
          <Image
            source={
              kind === 'species'
                ? art['green-turtle'].photo
                : require('../../../assets/figma/mobile/b459d.jpg')
            }
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            accessible={false}
          />
          <View style={s.featureCaption}>
            <Text style={s.featureTitle}>{featured.title}</Text>
            <Text style={s.featureBody}>{featured.summary}</Text>
          </View>
        </Pressable>
      )}
      <Text accessibilityRole="header" style={styles.heading}>
        {kind === 'waste'
          ? tr('Choose a category')
          : kind === 'species'
            ? tr('Explore wildlife')
            : tr('Quick tips')}
      </Text>
      {rowsOfCards.map((group) => {
        const selected = group.find((entry) => entry.slug === expanded);
        return (
          <Fragment key={group[0].slug}>
            <View style={s.cardRow}>
              {group.map((entry) => (
                <EntryCard
                  key={entry.slug}
                  entry={entry}
                  grid={kind === 'waste'}
                  expanded={expanded === entry.slug}
                  onPress={() => open(entry)}
                />
              ))}
              {group.length < columns && <View style={s.filler} />}
            </View>
            {selected && <EntryDetails entry={selected} />}
          </Fragment>
        );
      })}
      {error ? (
        <View style={s.detail}>
          <Text style={styles.body}>{tr('The guides could not be loaded.')}</Text>
          <SmallButton label={tr('Retry guides')} onPress={retry} />
        </View>
      ) : (
        !entries.length && (
          <Text style={styles.body}>
            {loading ? tr('Loading guides…') : tr('No matching entries in this collection.')}
          </Text>
        )
      )}
      {kind === 'waste' && (
        <>
          <View style={s.notice}>
            <Text style={styles.title}>{tr('Local rules can vary')}</Text>
            <Text style={styles.body}>
              {tr('Check your local collection program before disposing of hazardous or special items.')}
            </Text>
          </View>
          <SmallButton label={tr('Sorting quiz')} onPress={() => c.go('682:5716')} />
        </>
      )}
      {kind === 'tips' && <SmallButton label={tr('Daily missions')} onPress={() => c.go('670:5000')} />}
    </DetailPage>
  );
}

const s = StyleSheet.create({
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 48,
    paddingHorizontal: 14,
    borderRadius: 15,
    backgroundColor: '#f3f7f9',
  },
  input: {
    flex: 1,
    minWidth: 0,
    minHeight: 46,
    color: '#233d4c',
    fontFamily: 'AfacadFlux_400Regular',
    fontSize: 17,
    paddingVertical: 8,
  },
  searchIcon: { width: 17, height: 17 },
  clear: { minHeight: 44, justifyContent: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: {
    minHeight: 42,
    borderRadius: 22,
    paddingHorizontal: 13,
    backgroundColor: '#eff7fa',
    justifyContent: 'center',
  },
  link: {
    color: '#07667a',
    fontSize: 15,
    fontFamily: 'AfacadFlux_600SemiBold',
  },
  selectedChip: { backgroundColor: '#087b94' },
  selectedLabel: { color: '#fff' },
  feature: {
    borderRadius: 18,
    overflow: 'hidden',
    minHeight: 156,
    backgroundColor: '#2e5868',
    justifyContent: 'flex-end',
    paddingTop: 64,
  },
  featureCaption: {
    backgroundColor: 'rgba(4,31,46,0.76)',
    paddingHorizontal: 15,
    paddingVertical: 10,
  },
  featureTitle: {
    fontFamily: 'AfacadFlux_700Bold',
    fontSize: 23,
    color: '#fff',
  },
  featureBody: {
    fontFamily: 'AfacadFlux_400Regular',
    fontSize: 15,
    color: '#fff',
  },
  cardRow: { flexDirection: 'row', alignItems: 'stretch', gap: 10 },
  filler: { flex: 1 },
  card: {
    flex: 1,
    minWidth: 0,
    borderWidth: 1,
    borderColor: '#d6e2e8',
    backgroundColor: '#fff',
    borderRadius: 14,
    gap: 9,
  },
  gridCard: { padding: 13 },
  listCard: { padding: 10, flexDirection: 'row', alignItems: 'center' },
  activeBorder: { borderColor: '#0186a8', backgroundColor: '#f3fbfd' },
  pressed: { backgroundColor: '#e5f6fb' },
  cardText: { flex: 1, minWidth: 0, gap: 2 },
  meta: {
    color: '#396578',
    fontSize: 14,
    fontFamily: 'AfacadFlux_600SemiBold',
  },
  glyph: { width: 28, height: 28 },
  circle: {
    height: 44,
    width: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconTile: {
    width: 60,
    height: 62,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photo: { width: 68, height: 72, borderRadius: 10 },
  arrow: { width: 10, height: 14 },
  openArrow: { transform: [{ rotate: '90deg' }] },
  detail: { borderRadius: 12, backgroundColor: '#eef8fa', padding: 14, gap: 8 },
  notice: {
    borderRadius: 13,
    backgroundColor: '#fff5d8',
    padding: 14,
    gap: 4,
    marginTop: 8,
  },
});
