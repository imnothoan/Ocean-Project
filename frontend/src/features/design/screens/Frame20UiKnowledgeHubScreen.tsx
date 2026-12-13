import { tr } from '../../../i18n/messages';
import { Keyboard, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { DetailPage } from '../DetailPage';
import { GuideRow } from '../GuideCatalog';
import { SearchRow } from '../ScreenHeader';
import { Cover, reef, v, foam } from '../CitizenKit';
import { k, Mark } from '../CommunityKit';
import { colors } from '../../../theme/tokens';
import { matchesQuery } from '../communityView';
import { SmallButton, styles, useLiveData } from '../live';
import { matchesGuide, useGuides, type Entry, type Kind } from '../useGuides';

const topics = {
  waste: {
    frame: '263:2582',
    title: 'Waste sorting',
    short: 'Sorting',
    icon: 'sort',
    body: 'Know what goes where',
  },
  species: {
    frame: '272:204',
    title: 'Species library',
    short: 'Wild species',
    icon: 'leaf',
    body: 'Discover wildlife',
  },
  tips: {
    frame: '682:5379',
    title: 'Green living tips',
    short: 'Green living',
    icon: 'drop',
    body: 'Reuse, refill and reduce',
  },
} as const;

// High Fidelity 2.0 · 7850:1283
export function Frame20UiKnowledgeHubScreen() {
  const { c, data, loading: loadingProfile } = useLiveData();
  const { width, fontScale } = useWindowDimensions();
  const { rows, loading, error, retry } = useGuides();
  const saved = !!c.user && c.values.knowledgeView === 'saved';
  const showAll = c.values.knowledgeView === 'all';
  function filter(view: string) {
    Keyboard.dismiss();
    c.setValue('knowledgeView', view);
  }
  const query = c.values.knowledgeQuery || '';
  const searching = Boolean(query.trim());
  const visibleTopics = (Object.keys(topics) as Kind[]).filter((kind) =>
    matchesQuery(
      query,
      topics[kind].title,
      tr(topics[kind].title),
      tr(topics[kind].short),
      tr(topics[kind].body),
    ),
  );
  const results = saved
    ? rows.filter(
        (entry) => entry.frame_id && data.saved.includes(entry.frame_id) && matchesGuide(query, entry),
      )
    : searching || showAll
      ? rows.filter((entry) => matchesGuide(query, entry))
      : rows.filter((entry) => ['green-turtle', 'water-bottle'].includes(entry.slug));
  function browse(kind: Kind, selected?: Entry) {
    Keyboard.dismiss();
    if (selected?.frame_id) {
      c.go(selected.frame_id);
      return;
    }
    c.setValue(kind + ':search', selected?.title || '');
    c.setValue(kind + ':category', 'All');
    c.setValue(kind + ':expanded', selected?.slug || '');
    c.go(topics[kind].frame);
  }
  return (
    <DetailPage title={tr('Knowledge')} padding={20}>
      <View style={k.row}>
        <View style={k.grow}>
          <SearchRow
            id="guide-query"
            label={tr('Search topics and guides')}
            placeholder={tr(
              saved
                ? 'Search saved guides'
                : width < 375
                  ? 'Search guides'
                  : 'Guides, species, eco tips…',
            )}
            value={query}
            change={(text) => c.setValue('knowledgeQuery', text)}
          />
        </View>
        {c.user && (
          <Pressable
            testID="saved-guides"
            accessibilityRole="button"
            accessibilityLabel={tr('My saved guides')}
            accessibilityState={{ selected: saved }}
            aria-pressed={saved}
            style={[k.action, { borderRadius: 22, backgroundColor: saved ? colors.aqua : foam }]}
            onPress={() => filter(saved ? '' : 'saved')}
          >
            <Mark name="bookmark" color={saved ? colors.navy : colors.primary} fill={saved} />
          </Pressable>
        )}
      </View>
      {!searching && !saved && (
        <View style={{ marginVertical: 8 }}>
          <Cover
            source={reef}
            title={tr('Ocean in focus')}
            subtitle={tr('Discover life below the surface')}
            height={178}
            open={() => browse('species')}
          />
        </View>
      )}
      {!saved && !!visibleTopics.length && (
        <>
          <Text style={v.sub} accessibilityRole="header">
            {tr('Explore topics')}
          </Text>
          <View style={{ flexDirection: width / fontScale < 298 ? 'column' : 'row', gap: 9 }}>
            {visibleTopics.map((kind) => (
              <Pressable
                key={kind}
                accessibilityLabel={tr(topics[kind].title)}
                accessibilityRole="button"
                onPress={() => browse(kind)}
                style={({ pressed }) => [
                  s.topic,
                  width < 355 && { paddingHorizontal: 6 },
                  width / fontScale < 298 ? k.row : { flex: 1 },
                  kind === 'species' && { backgroundColor: '#E6F7F0' },
                  pressed && k.press,
                ]}
              >
                <Mark
                  name={topics[kind].icon}
                  color={kind === 'species' ? '#00766B' : colors.aquaPressed}
                  size={25}
                />
                <Text style={[k.strong, { fontSize: 18, lineHeight: 21 }]}>
                  {tr(topics[kind].short)}
                </Text>
              </Pressable>
            ))}
          </View>
        </>
      )}
      <View style={k.row}>
        <Text accessibilityRole="header" style={[v.sub, k.grow]}>
          {tr(
            saved
              ? 'My saved guides'
              : searching
                ? 'Search results'
                : showAll
                  ? 'All guides'
                  : 'Before a beach trip',
          )}
        </Text>
        {!searching && (
          <Pressable
            accessibilityRole="button"
            style={k.action}
            onPress={() => filter(saved || showAll ? '' : 'all')}
          >
            <Text style={k.link}>
              {tr(saved ? 'Browse guides' : showAll ? 'Show featured' : 'See all')}
            </Text>
          </Pressable>
        )}
      </View>
      {results.map((entry) => (
        <GuideRow key={entry.slug} entry={entry} hub onPress={() => browse(entry.kind, entry)} />
      ))}
      {error ? (
        <>
          <Text style={styles.body}>{tr('The guides could not be loaded.')}</Text>
          <SmallButton label={tr('Retry guides')} onPress={retry} />
        </>
      ) : (
        !results.length && (
          <Text style={styles.body}>
            {loading || (saved && loadingProfile)
              ? tr('Loading guides…')
              : tr(
                  saved && !searching
                    ? 'Save a guide while reading to find it here.'
                    : 'No matching guides.',
                )}
          </Text>
        )
      )}
    </DetailPage>
  );
}
const s = StyleSheet.create({
  topic: {
    minWidth: 0,
    paddingVertical: 13,
    paddingHorizontal: 10,
    backgroundColor: foam,
    borderRadius: 16,
    gap: 12,
  },
});
