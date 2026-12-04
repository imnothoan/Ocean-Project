import { tr } from '../../../i18n/messages';
import { useState } from 'react';
import { Image } from 'expo-image';
import { Keyboard, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { DetailPage } from '../DetailPage';
import { GuideThumbnail } from '../GuideCatalog';
import { matchesQuery } from '../communityView';
import { SmallButton, styles, useLiveData } from '../live';
import { matchesGuide, useGuides, type Entry, type Kind } from '../useGuides';

const topics = {
  waste: {
    frame: '263:2582',
    title: 'Waste sorting',
    body: 'Know what goes where',
    icon: require('../../../../assets/figma/mobile/e7df7.svg'),
    color: '#188fc0',
  },
  species: {
    frame: '272:204',
    title: 'Species library',
    body: 'Discover wildlife',
    icon: require('../../../../assets/figma/mobile/ff29f.svg'),
    color: '#b4e5dd',
  },
  tips: {
    frame: '682:5379',
    title: 'Green living tips',
    body: 'Reuse, refill and reduce',
    icon: require('../../../../assets/figma/mobile/f15be.svg'),
    color: '#498d7e',
  },
};

// Figma 244:550
export function Frame20UiKnowledgeHubScreen() {
  const { c } = useLiveData();
  const { rows, loading, error, retry } = useGuides();
  const [showAll, setShowAll] = useState(false);
  const query = c.values.knowledgeQuery || '';
  const searching = Boolean(query.trim());
  const visibleTopics = (Object.keys(topics) as Kind[]).filter((kind) =>
    matchesQuery(query, topics[kind].title, tr(topics[kind].title), tr(topics[kind].body)),
  );
  const results =
    searching || showAll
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
    <DetailPage title={tr('Knowledge')}>
      <View style={s.search}>
        <Image
          source={require('../../../../assets/figma/mobile/7e0fa.svg')}
          style={s.searchIcon}
          accessible={false}
        />
        <TextInput
          accessibilityLabel={tr('Search topics and guides')}
          placeholder={tr('Guides, species, eco tips…')}
          style={s.input}
          value={query}
          onChangeText={(text) => c.setValue('knowledgeQuery', text)}
          placeholderTextColor="#576d7a"
          returnKeyType="search"
          onSubmitEditing={() => Keyboard.dismiss()}
        />
        {!!query && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={tr('Clear search')}
            onPress={() => c.setValue('knowledgeQuery', '')}
            style={s.clear}
          >
            <Text style={s.link}>{tr('Clear')}</Text>
          </Pressable>
        )}
      </View>
      {!searching && (
        <View style={s.hero}>
          <Image
            source={require('../../../../assets/figma/mobile/978c5.jpg')}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            accessible={false}
          />
          <View style={s.caption}>
            <Text style={s.heroTitle}>{tr('A healthier ocean starts with us.')}</Text>
          </View>
        </View>
      )}
      {!!visibleTopics.length && (
        <>
          <Text style={styles.heading} accessibilityRole="header">
            {tr('Explore topics')}
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={true}
            contentContainerStyle={s.topicList}
            keyboardShouldPersistTaps="handled"
          >
            {visibleTopics.map((kind) => (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={tr(topics[kind].title)}
                key={kind}
                style={s.topic}
                onPress={() => browse(kind)}
              >
                <View style={[s.topicIcon, { backgroundColor: topics[kind].color }]}>
                  <Image
                    source={topics[kind].icon}
                    contentFit="contain"
                    accessible={false}
                    style={s.icon}
                  />
                </View>
                <Text style={styles.title}>{tr(topics[kind].title)}</Text>
                <Text style={styles.body}>{tr(topics[kind].body)}</Text>
              </Pressable>
            ))}
          </ScrollView>
        </>
      )}
      <View style={s.heading}>
        <Text accessibilityRole="header" style={[styles.heading, s.headingText]}>
          {searching ? tr('Search results') : showAll ? tr('All guides') : tr('Featured guides')}
        </Text>
        {!searching && (
          <SmallButton
            label={showAll ? tr('Show featured') : tr('See all')}
            onPress={() => setShowAll(!showAll)}
          />
        )}
      </View>
      {results.map((entry) => (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={entry.title}
          testID={'knowledge-' + entry.slug}
          key={entry.slug}
          style={s.card}
          onPress={() => browse(entry.kind, entry)}
        >
          <GuideThumbnail slug={entry.slug} compact={false} />
          <View style={s.copy}>
            <Text style={s.tag}>{entry.categories.map((category) => tr(category)).join(' · ')}</Text>
            <Text style={styles.title}>{entry.title}</Text>
            <Text style={styles.body}>{entry.summary}</Text>
          </View>
          <Image
            source={require('../../../../assets/figma/mobile/6262d.svg')}
            style={s.arrow}
            accessible={false}
          />
        </Pressable>
      ))}
      {error ? (
        <>
          <Text style={styles.body}>{tr('The guides could not be loaded.')}</Text>
          <SmallButton label={tr('Retry guides')} onPress={retry} />
        </>
      ) : (
        !results.length && (
          <Text style={styles.body}>{loading ? tr('Loading guides…') : tr('No matching guides.')}</Text>
        )
      )}
    </DetailPage>
  );
}
const s = StyleSheet.create({
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#f3f7f9',
    borderRadius: 15,
    minHeight: 48,
    paddingHorizontal: 14,
  },
  searchIcon: { width: 17, height: 17 },
  input: {
    minWidth: 0,
    flex: 1,
    minHeight: 46,
    paddingVertical: 8,
    color: '#233d4c',
    fontFamily: 'AfacadFlux_400Regular',
    fontSize: 17,
  },
  clear: { minHeight: 44, justifyContent: 'center' },
  link: { color: '#09697d', fontFamily: 'AfacadFlux_600SemiBold', fontSize: 15 },
  hero: {
    minHeight: 156,
    justifyContent: 'flex-end',
    overflow: 'hidden',
    borderRadius: 18,
    backgroundColor: '#3a6877',
    paddingTop: 55,
  },
  caption: { backgroundColor: 'rgba(4,31,46,0.65)', paddingHorizontal: 14, paddingVertical: 10 },
  heroTitle: { fontFamily: 'AfacadFlux_700Bold', fontSize: 24, color: '#fff' },
  topicList: { alignItems: 'stretch', gap: 8, paddingBottom: 6 },
  topic: { padding: 12, gap: 4, width: 159, borderRadius: 13, backgroundColor: '#e8f6f8' },
  topicIcon: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 38,
    height: 38,
    borderRadius: 12,
  },
  icon: { width: 24, height: 24 },
  heading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 8,
  },
  headingText: { flex: 1, marginTop: 0 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 11,
    borderColor: '#d6e2e8',
    borderWidth: 1,
    borderRadius: 14,
  },
  copy: { flex: 1, minWidth: 0, gap: 2 },
  tag: { fontFamily: 'AfacadFlux_600SemiBold', fontSize: 14, color: '#396578' },
  arrow: { width: 10, height: 14 },
});
