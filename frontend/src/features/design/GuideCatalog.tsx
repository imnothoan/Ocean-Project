import { tr } from '../../i18n/messages';
import { Fragment } from 'react';
import {
  Keyboard,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { colors } from '../../theme/tokens';
import { k, Mark, Primary } from './CommunityKit';
import { Cover, v } from './CitizenKit';
import { SearchRow } from './ScreenHeader';
import { useCommunity } from './CommunityContext';
import { communityPhoto } from './communityPhotos';
import { Image } from 'expo-image';
import Svg, { Path } from 'react-native-svg';
import { guidePreview, matchesGuide, useGuides, type Entry, type Kind } from './useGuides';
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
export const beach = require('../../../assets/figma/mobile/b459d.jpg');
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
export function GuideRow({
  entry,
  onPress,
  expanded,
  hub = false,
}: {
  entry: Entry;
  onPress: () => void;
  expanded?: boolean;
  hub?: boolean;
}) {
  const grid = !hub && entry.kind === 'waste';
  const photo = entry.slug === 'water-bottle' ? beach : art[entry.slug]?.photo;
  const feature = hub && !!photo;
  const preview = hub ? guidePreview(entry) : entry;
  const labels = { species: 'Wild species', waste: 'Waste sorting', tips: 'Green living' };
  return (
    <Pressable
      testID={(hub ? 'knowledge-' : 'guide-') + entry.slug}
      accessibilityRole="button"
      accessibilityLabel={preview.title}
      accessibilityState={expanded === undefined ? undefined : { expanded }}
      aria-expanded={expanded}
      onPress={onPress}
      style={({ pressed }) => [
        grid
          ? [v.outline, s.gridCard]
          : feature
            ? [k.row, v.outline, s.article]
            : [k.row, s.listCard, !hub && k.grow],
        expanded && s.current,
        pressed && k.press,
      ]}
    >
      {feature ? (
        <Image accessible={false} source={photo} style={s.articlePhoto} contentFit="cover" />
      ) : (
        <GuideThumbnail slug={entry.slug} compact={grid} />
      )}
      <View style={[!grid && k.grow, { gap: 3 }]}>
        {hub && (
          <Text style={s.kicker}>
            {tr(labels[entry.kind])} · {tr(entry.slug === 'green-turtle' ? '2 min' : '1 min')}
          </Text>
        )}
        <Text style={k.strong}>{preview.title}</Text>
        <Text style={k.meta}>{preview.summary}</Text>
      </View>
      {!grid && !feature && (
        <View style={expanded && { transform: [{ rotate: '90deg' }] }}>
          <Mark name="arrow" size={17} />
        </View>
      )}
    </Pressable>
  );
}

export function ActionGroup({ wildlife = false }: { wildlife?: boolean }) {
  const { controller: c, groups } = useCommunity();
  const group =
    groups.find((g) => g.id === (wildlife ? 'turtle-watch-circle' : 'da-nang-green-crew')) ??
    groups.find((g) => g.category === (wildlife ? 'Wildlife' : 'Cleanup'));
  if (!group) return null;
  return (
    <>
      <Text accessibilityRole="header" style={[v.sub, { marginTop: 12 }]}>
        {tr('Take action together')}
      </Text>
      <Pressable
        testID={wildlife ? 'wildlife-community' : 'cleanup-community'}
        accessibilityRole="button"
        style={({ pressed }) => [k.row, s.listCard, pressed && k.press]}
        onPress={() => {
          c.setValue('groupId', group.id);
          c.go('119:3037');
        }}
      >
        <Image
          accessible={false}
          source={
            wildlife ? art['green-turtle'].photo : (communityPhoto(group.image_key)?.source ?? beach)
          }
          style={s.photo}
        />
        <View style={k.grow}>
          <Text style={k.strong}>{group.name}</Text>
          <Text style={k.meta}>
            {tr(wildlife ? 'Meet other wildlife observers' : 'Join a beach cleanup group')}
          </Text>
        </View>
        <Mark name="arrow" size={17} />
      </Pressable>
    </>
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
    (entry) =>
      (category === 'All' || entry.categories.includes(category)) && matchesGuide(query, entry),
  );
  const filters = [...new Set([...defaultFilters[kind], ...rows.flatMap((entry) => entry.categories)])];
  const featured =
    kind === 'waste' || query.trim() || category !== 'All'
      ? undefined
      : rows.find((entry) => entry.slug === (kind === 'species' ? 'green-turtle' : 'water-bottle'));
  const catalog = kind === 'tips' && featured ? entries.filter((e) => e !== featured) : entries;
  const columns = kind === 'waste' && width / fontScale >= 310 ? 2 : 1;
  const rowsOfCards: Entry[][] = [];
  for (let i = 0; i < catalog.length; i += columns) rowsOfCards.push(catalog.slice(i, i + columns));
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
    <DetailPage title={tr(titles[kind])} padding={20}>
      {(kind !== 'tips' || !!query) && (
        <SearchRow
          id="catalog-query"
          label={tr(searchLabel)}
          placeholder={tr(kind === 'waste' ? 'Find an item, like a bottle' : searchLabel)}
          value={query}
          change={(value) => {
            setExpanded('');
            c.setValue(kind + ':search', value);
          }}
        />
      )}
      {kind === 'tips' && featured && (
        <Cover
          source={beach}
          title={tr('Pack fewer single-use items')}
          subtitle={tr('Before heading to the beach')}
          height={192}
          label={tr('Featured · {title}', { title: featured.title })}
          open={() => open(featured)}
        />
      )}
      {kind !== 'waste' && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 6 }}>
          {['All', ...filters].map((name) => (
            <Pressable
              key={name}
              accessibilityRole="button"
              accessibilityLabel={tr(name === 'Home' ? 'At home' : name)}
              accessibilityState={{ selected: category === name }}
              aria-selected={category === name}
              onPress={() => selectCategory(name)}
              style={[
                s.chip,
                kind === 'tips' && width / fontScale < 400 && { flexBasis: '29%' },
              ]}
            >
              <View style={[s.pill, category === name && { backgroundColor: colors.aqua }]}>
                <Text
                  style={[k.link, { textAlign: 'center', color: category === name ? colors.navy : colors.ink }]}
                >
                  {tr(name === 'Home' ? 'At home' : name)}
                </Text>
              </View>
            </Pressable>
          ))}
        </View>
      )}
      {kind === 'species' && featured && (
        <Cover
          height={188}
          label={tr('Featured · {title}', { title: featured.title })}
          source={art[featured.slug]?.photo}
          title={featured.title}
          subtitle={featured.summary}
          open={() => open(featured)}
        />
      )}
      <Text
        accessibilityRole="header"
        style={[v.sub, { marginTop: kind === 'tips' ? 4 : 14, marginBottom: 6 }]}
      >
        {tr(
          kind === 'waste'
            ? 'Choose a category'
            : kind === 'species'
              ? 'Explore wildlife'
              : 'Small changes to try',
        )}
      </Text>
      {kind === 'tips' && featured && (
        <>
          <GuideRow entry={featured} hub onPress={() => open(featured)} />
          <Pressable
            testID="tips-to-pet"
            accessibilityRole="button"
            onPress={() => c.go('269:124')}
            style={({ pressed }) => [k.row, v.outline, s.article, pressed && k.press]}
          >
            <Image
              style={s.articlePhoto}
              accessible={false}
              source={require('../../../assets/figma/mobile/688fb.jpg')}
            />
            <View style={k.grow}>
              <Text style={s.kicker}>
                {tr('Waste sorting')} · {tr('1 min')}
              </Text>
              <Text style={k.strong}>{tr('Keep PET bottles separate')}</Text>
              <Text style={k.meta}>{tr('Prepare a bottle for collection.')}</Text>
            </View>
          </Pressable>
          <ActionGroup />
          <Text accessibilityRole="header" style={[v.sub, { marginTop: 12 }]}>
            {tr('More tips')}
          </Text>
        </>
      )}
      {rowsOfCards.map((group) => {
        const selected = group.find((entry) => entry.slug === expanded);
        return (
          <Fragment key={group[0].slug}>
            <View style={s.cardRow}>
              {group.map((entry) => (
                <GuideRow
                  key={entry.slug}
                  entry={entry}
                  expanded={entry.frame_id ? undefined : expanded === entry.slug}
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
          <View style={{ marginTop: 12 }}>
            <Primary label={tr('Sorting quiz')} press={() => c.go('682:5716')} />
          </View>
          <View style={s.notice}>
            <Text style={styles.title}>{tr('Local rules can vary')}</Text>
            <Text style={styles.body}>
              {tr(
                'Check your local collection program before disposing of hazardous or special items.',
              )}
            </Text>
          </View>
        </>
      )}
      {kind === 'tips' && <SmallButton label={tr('Daily missions')} onPress={() => c.go('670:5000')} />}
    </DetailPage>
  );
}

const s = StyleSheet.create({
  chip: { justifyContent: 'center', minHeight: 44, minWidth: 44, flexGrow: 1 },
  pill: {
    paddingVertical: 7,
    paddingHorizontal: 6,
    alignItems: 'center',
    borderRadius: 22,
    backgroundColor: colors.surface,
  },
  cardRow: { flexDirection: 'row', alignItems: 'stretch', gap: 10 },
  gridCard: { flex: 1, minWidth: 0, padding: 12, gap: 5 },
  listCard: { minWidth: 0, borderBottomWidth: 1, borderBottomColor: colors.line, paddingVertical: 12 },
  current: { backgroundColor: '#EBF8FB', borderColor: colors.primary },
  filler: { flex: 1, padding: 13 },
  kicker: { ...k.link, fontSize: 14, lineHeight: 18, textTransform: 'uppercase' },
  article: { minHeight: 120, padding: 7, marginBottom: 4, gap: 12 },
  articlePhoto: {
    width: '32%',
    minHeight: 104,
    alignSelf: 'stretch',
    borderRadius: 12,
    backgroundColor: colors.surface,
  },
  glyph: { width: 28, height: 28 },
  circle: { height: 44, width: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  iconTile: { width: 60, height: 62, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  photo: { width: 68, height: 72, borderRadius: 10 },
  detail: { borderRadius: 14, backgroundColor: '#eef8fa', padding: 14, gap: 8 },
  notice: { marginTop: 8, gap: 10 },
});
