import { tr } from '../../../i18n/messages';
import { useState } from 'react';
import { Image } from 'expo-image';
import { Keyboard, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Frame } from '../components';
import { matchesQuery } from '../communityView';
import { GuideThumbnail } from '../GuideCatalog';
import { FlowSection, SmallButton, styles, useLiveData } from '../live';
import { useGuides } from '../useGuides';

type Choice = {
  title: string;
  displayTitle?: string;
  subtitle: string;
  id: string;
  photo?: number;
  slug?: string;
};

// Standard answers drawn in Figma 230:2029. Additional species come from the published field guide.
const suggested: Choice[] = [
  {
    title: 'Green sea turtle',
    subtitle: 'Chelonia mydas',
    id: '255:720',
    photo: require('../../../../assets/figma/mobile/ebf16.png'),
  },
  {
    title: 'Hawksbill sea turtle',
    subtitle: 'Eretmochelys imbricata',
    id: '255:746',
    photo: require('../../../../assets/figma/mobile/ad719.png'),
  },
  {
    title: 'Dugong',
    subtitle: 'Dugong dugon',
    id: '255:771',
    photo: require('../../../../assets/figma/mobile/aec38.png'),
  },
];
const unsure = { title: 'Not sure', subtitle: 'A reviewer can help identify', id: '255:785' };

export function Frame11RareSpeciesTypeScreen() {
  const { c } = useLiveData();
  const guide = useGuides('species');
  const [query, setQuery] = useState('');
  const [showAll, setShowAll] = useState(false);
  const selected = c.values.species;
  const searching = !!query.trim();
  const catalog: Choice[] = guide.rows
    .filter((entry) => !suggested.some((item) => item.title === entry.canonicalTitle))
    .map((entry) => ({
      title: entry.canonicalTitle,
      displayTitle: entry.title,
      subtitle: entry.summary,
      slug: entry.slug,
      id: 'species-' + entry.slug,
    }));
  if (
    selected &&
    selected !== unsure.title &&
    ![...suggested, ...catalog].some((item) => item.title === selected)
  ) {
    catalog.push({ title: selected, subtitle: 'Selected in this report', id: 'selected-species' });
  }
  const choices = [
    ...suggested,
    ...catalog.filter((item) => showAll || searching || item.title === selected),
  ].filter((item) => matchesQuery(query, item.title, item.displayTitle, tr(item.title), item.subtitle));
  const canContinue =
    selected === unsure.title || choices.some((choice) => choice.title === selected);

  function select(choice: Choice) {
    Keyboard.dismiss();
    c.setValue('species', choice.title);
  }
  return (
    <Frame id="230:2029" width={393} height={852} background="#fff">
      <FlowSection top={66} padding={24}>
        <View style={s.header}>
          <Pressable
            testID="892:2903"
            accessibilityRole="button"
            accessibilityLabel={tr('Back')}
            onPress={c.back}
            style={s.headerButton}
          >
            <Image
              source={require('../../../../assets/figma/mobile/7330f.svg')}
              style={s.headerArt}
            />
          </Pressable>
          <Text accessibilityRole="header" style={s.headerTitle}>
            {tr('Report Rare Species')}
          </Text>
          <Pressable
            testID="892:2906"
            accessibilityRole="button"
            accessibilityLabel={showAll ? tr('Show suggested species') : tr('Browse all species')}
            accessibilityState={{ expanded: showAll }}
            aria-expanded={showAll}
            onPress={() => {
              Keyboard.dismiss();
              setQuery('');
              setShowAll(!showAll);
            }}
            style={s.headerButton}
          >
            <Image
              source={require('../../../../assets/figma/mobile/9fd81.svg')}
              style={s.headerArt}
            />
            <Image
              source={require('../../../../assets/figma/mobile/c9b94.svg')}
              style={s.menuIcon}
            />
          </Pressable>
        </View>
        <View style={s.header}>
          <Text style={s.tag}>{tr('STEP 2 / 4')}</Text>
          <Text style={s.tag}>{tr('RARE SPECIES')}</Text>
        </View>
        <View style={s.track}>
          <View style={s.progress} />
        </View>
        <Text style={[styles.heading, s.heading]}>{tr('Which species was it?')}</Text>
        <Text style={styles.body}>{tr('Select a species or choose Not sure.')}</Text>
        <View style={s.search}>
          <Image source={require('../../../../assets/figma/mobile/1bf9d.svg')} style={s.icon} />
          <TextInput
            testID="255:718"
            accessibilityLabel={tr('Search species')}
            value={query}
            onChangeText={setQuery}
            placeholder={tr('Search species')}
            placeholderTextColor="#526b79"
            autoCorrect={false}
            returnKeyType="search"
            onSubmitEditing={() => Keyboard.dismiss()}
            style={s.input}
          />
          {!!query && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={tr('Clear search')}
              onPress={() => setQuery('')}
              style={s.clear}
            >
              <Text style={s.link}>{tr('Clear')}</Text>
            </Pressable>
          )}
        </View>
        {(showAll || searching) && guide.loading && (
          <Text style={styles.body}>{tr('Loading the species library…')}</Text>
        )}
        {(showAll || searching) && !!guide.error && (
          <View style={s.copy}>
            <Text accessibilityLiveRegion="polite" style={styles.body}>
              {tr('The species library could not load.')}
            </Text>
            <SmallButton label={tr('Retry species library')} onPress={guide.retry} />
          </View>
        )}
        {!choices.length && !guide.loading && !guide.error && (
          <Text style={styles.body}>{tr('No species match this search.')}</Text>
        )}
        {[...choices, unsure].map((choice: Choice) => {
          const checked = choice.title === selected;
          return (
            <Pressable
              key={choice.id}
              testID={choice.id}
              accessibilityRole="radio"
              accessibilityLabel={choice.displayTitle ?? tr(choice.title)}
              accessibilityState={{ checked }}
              aria-checked={checked}
              onPress={() => select(choice)}
              style={[s.card, checked && s.selected]}
            >
              <View style={s.photo}>
                {choice.photo ? (
                  <Image source={choice.photo} contentFit="cover" style={StyleSheet.absoluteFill} />
                ) : choice.slug ? (
                  <GuideThumbnail slug={choice.slug} compact />
                ) : (
                  <Image
                    source={require('../../../../assets/figma/mobile/4c6dd.svg')}
                    style={s.icon}
                  />
                )}
              </View>
              <View style={s.copy}>
                <Text style={s.name}>{choice.displayTitle ?? tr(choice.title)}</Text>
                <Text style={s.subtitle}>
                  {choice === unsure ? tr(choice.subtitle) : choice.subtitle}
                </Text>
              </View>
              <View style={[s.radio, checked && s.checked]}>
                {checked && <View style={s.dot} />}
              </View>
            </Pressable>
          );
        })}
        <View style={s.tip}>
          <View style={s.badge}>
            <Image source={require('../../../../assets/figma/mobile/dc501.svg')} style={s.icon} />
          </View>
          <View style={s.copy}>
            <Text style={s.name}>{tr('Identification tip')}</Text>
            <Text style={s.subtitle}>{tr('Use a photo when identification is uncertain.')}</Text>
          </View>
        </View>
        <Pressable
          testID="255:799"
          accessibilityRole="button"
          accessibilityLabel={tr('Continue')}
          disabled={!canContinue}
          accessibilityState={{ disabled: !canContinue }}
          aria-disabled={!canContinue}
          onPress={() => {
            Keyboard.dismiss();
            c.go('230:2121');
          }}
          style={[s.next, !canContinue && s.disabled]}
        >
          <Text style={s.nextLabel}>{tr('Continue')}</Text>
        </Pressable>
      </FlowSection>
    </Frame>
  );
}

const s = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 },
  headerButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  headerArt: { width: 43, height: 43 },
  menuIcon: { width: 26, height: 24, position: 'absolute' },
  headerTitle: {
    flexShrink: 1,
    overflow: 'hidden',
    borderRadius: 22,
    backgroundColor: '#a5e0f2',
    paddingHorizontal: 15,
    paddingVertical: 9,
    textAlign: 'center',
    ...styles.title,
    color: '#3f596b',
  },
  tag: { fontSize: 14, fontFamily: 'AfacadFlux_600SemiBold', color: '#3f596b' },
  track: { height: 5, borderRadius: 3, backgroundColor: '#e6f3f8' },
  progress: { width: '50%', height: 5, borderRadius: 3, backgroundColor: '#43c4d6' },
  heading: { fontSize: 23, marginTop: 6 },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: '#d8e5ec',
    minHeight: 44,
    paddingHorizontal: 12,
    marginTop: 5,
  },
  icon: { width: 22, height: 22 },
  input: {
    flex: 1,
    minWidth: 0,
    paddingVertical: 9,
    color: '#091727',
    fontFamily: 'AfacadFlux_400Regular',
    fontSize: 16,
  },
  clear: { minHeight: 44, justifyContent: 'center' },
  link: { color: '#006c86', fontSize: 15, fontFamily: 'AfacadFlux_600SemiBold' },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 69,
    paddingVertical: 6,
    paddingLeft: 9,
    paddingRight: 15,
    borderWidth: 1,
    borderColor: '#d8e5ec',
    borderRadius: 12,
  },
  selected: { borderColor: '#43c4d6', backgroundColor: '#eaf8fb' },
  photo: {
    width: 63,
    height: 55,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#eaf8fb',
    justifyContent: 'center',
    alignItems: 'center',
  },
  copy: { flex: 1, minWidth: 0, gap: 2 },
  name: { fontFamily: 'AfacadFlux_600SemiBold', fontSize: 16, color: '#091727' },
  subtitle: { fontFamily: 'AfacadFlux_400Regular', fontSize: 14, color: '#3f596b' },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#cadde4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checked: { backgroundColor: '#0186a8', borderColor: '#0186a8' },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#fff' },
  tip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 65,
    padding: 10,
    marginTop: 8,
    borderRadius: 13,
    backgroundColor: '#eaf8fb',
  },
  badge: {
    width: 43,
    height: 43,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#cff4fa',
  },
  next: {
    backgroundColor: '#43c4d6',
    minHeight: 46,
    padding: 10,
    marginTop: 18,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: { backgroundColor: '#d8e5ec' },
  nextLabel: { fontSize: 17, fontFamily: 'AfacadFlux_700Bold', color: '#123c49' },
});
