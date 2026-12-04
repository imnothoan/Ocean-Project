import { tr } from '../../i18n/messages';
import { Image } from 'expo-image';
import { Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { DetailPage } from './DetailPage';
import { SmallButton, styles, useLiveData } from './live';
import { startFieldReport } from './reportDraft';
import { shareText } from './share';
import { useGuides, type Entry, type Kind } from './useGuides';

const wasteSteps = [
  ['Empty the bottle', 'Remove the remaining liquid.'],
  ['Rinse if needed', 'Follow your collection program’s directions for food and drink residue.'],
  ['Check the shape', 'Only flatten bottles if your collection program asks you to.'],
  ['Check the cap', 'Your local program may ask you to leave it on or take it off.'],
];
const turtleSteps = [
  ['Watch from a distance', 'Give turtles room to feed, surface and return to sea.'],
  ['Keep beaches safe', 'Leave nesting areas quiet and dark. Take litter home.'],
  ['Report a sighting', 'Record what you saw from a safe place. Keep nesting locations private.'],
];
const reusableSteps = [
  ['Carry a reusable bottle', 'Refill it wherever safe drinking water is available.'],
  ['Bring your own bag', 'Keep a bag by the door or in your backpack.'],
  ['Skip extra straws', 'When you do not need one, ask for your drink without a straw.'],
  ['Pack food in reusable containers', 'Wash containers between outings.'],
  ['Bring your own utensils', 'Keep a clean set with your lunch or picnic supplies.'],
];
function Checklist({ kind }: { kind: Kind }) {
  const { c } = useLiveData();
  const waste = kind === 'waste';
  const list = waste ? wasteSteps : kind === 'species' ? turtleSteps : reusableSteps;
  const done = (c.values['guide:recycling-steps'] || '').split('|').filter(Boolean);
  return (
    <>
      {waste && (
        <Text accessibilityLiveRegion="polite" style={s.eyebrow}>
          {tr('{length} of {length2} steps checked', { length: done.length, length2: list.length })}
        </Text>
      )}
      {list.map(([title, description], index) => {
        const checked = done.includes(title);
        const content = (
          <>
            <View style={[s.number, waste && checked && s.checked]}>
              <Text style={s.numberLabel}>{waste && checked ? '✓' : index + 1}</Text>
            </View>
            <View style={s.copy}>
              <Text style={styles.title}>{tr(title)}</Text>
              <Text style={styles.body}>{tr(description)}</Text>
            </View>
          </>
        );
        return waste ? (
          <Pressable
            key={title}
            testID={'recycling-step-' + (index + 1)}
            accessibilityRole="checkbox"
            accessibilityLabel={title}
            accessibilityState={{ checked }}
            aria-checked={checked}
            style={[s.row, checked && s.selected]}
            onPress={() =>
              c.setValue(
                'guide:recycling-steps',
                (checked ? done.filter((step) => step !== title) : [...done, title]).join('|'),
              )
            }
          >
            {content}
          </Pressable>
        ) : (
          <View key={title} style={s.row}>
            {content}
          </View>
        );
      })}
    </>
  );
}
function Cover({ kind, entry }: { kind: Kind; entry: Entry }) {
  if (kind === 'waste')
    return (
      <View style={[s.cover, s.bottle]}>
        <Image
          source={require('../../../assets/figma/mobile/558ab.svg')}
          style={s.bottleIcon}
          contentFit="contain"
          accessible={false}
        />
      </View>
    );
  return (
    <View style={s.cover}>
      <Image
        source={
          kind === 'species'
            ? require('../../../assets/figma/mobile/88448.jpg')
            : require('../../../assets/figma/mobile/8dd33.jpg')
        }
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        accessible={false}
      />
      {kind === 'species' && (
        <View style={s.caption}>
          <Text accessibilityRole="header" style={s.coverTitle}>
            {entry.title}
          </Text>
          <Text style={s.coverText}>{tr('Chelonia mydas')}</Text>
        </View>
      )}
    </View>
  );
}

export function GuideDetail({ kind }: { kind: Kind }) {
  const { c } = useLiveData();
  const { rows, loading, error, retry } = useGuides(kind);
  const entry = rows.find((item) => item.frame_id === c.id);
  const species = kind === 'species',
    waste = kind === 'waste';
  const label = waste ? 'Plastic' : species ? 'Species detail' : 'Green living guide';
  function primary() {
    if (species) startFieldReport(c, 'animal', entry?.canonicalTitle);
    else if (waste) {
      const search =
        Platform.OS === 'ios'
          ? 'https://maps.apple.com/?q=recycling+center'
          : 'https://www.google.com/maps/search/?api=1&query=recycling+center';
      c.run(() => Linking.openURL(search));
    } else c.binding.actions['682:5623']();
  }
  return (
    <DetailPage title={tr(label)}>
      {entry ? (
        <>
          <Cover kind={kind} entry={entry} />
          <Text style={s.eyebrow}>
            {entry.categories.map((value) => tr(value)).join(' · ')} · {entry.source_name}
          </Text>
          {!species && (
            <Text accessibilityRole="header" style={s.title}>
              {waste ? entry.title : tr('5 easy ways to cut single-use plastic')}
            </Text>
          )}
          {species && (
            <Text accessibilityRole="header" style={styles.heading}>
              {tr('About this species')}
            </Text>
          )}
          <Text style={styles.body}>{entry.detail}</Text>
          {species && (
            <View style={s.habitat}>
              <Text style={s.eyebrow}>{tr('Habitat')}</Text>
              <Text style={styles.title}>{tr('Tropical and subtropical oceans')}</Text>
              <Text style={styles.body}>
                {tr('Threats include bycatch, marine debris and damage to nesting habitat.')}
              </Text>
            </View>
          )}
          <Text accessibilityRole="header" style={styles.heading}>
            {waste
              ? tr('Before recycling')
              : species
                ? tr('How you can help')
                : tr('On your next outing')}
          </Text>
          <Checklist kind={kind} />
          <SmallButton
            label={tr('Source · {source_name}', { source_name: entry.source_name })}
            onPress={() => c.run(() => Linking.openURL(entry.source_url))}
          />
          <View style={s.tools}>
            <Pressable
              testID="guideSave"
              accessibilityRole="button"
              accessibilityLabel={c.binding.labels.guideSave}
              onPress={c.binding.actions.guideSave}
              style={s.tool}
            >
              <Text style={s.toolText}>{c.binding.labels.guideSave}</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={tr('Share guide')}
              onPress={() =>
                c.run(async () => {
                  await shareText(entry.title + '\n' + entry.source_url);
                })
              }
              style={s.tool}
            >
              <Text style={s.toolText}>{tr('Share guide')}</Text>
            </Pressable>
          </View>
          <Pressable
            testID={species ? '274:352' : waste ? '269:179' : '682:5623'}
            accessibilityRole="button"
            onPress={primary}
            style={s.primary}
          >
            <Text style={s.primaryText}>
              {waste
                ? tr('Find a recycling point')
                : species
                  ? tr('Report a wildlife sighting')
                  : c.binding.labels['682:5623']}
            </Text>
          </Pressable>
          {species && <SmallButton label={tr('Explore more species')} onPress={() => c.go('272:204')} />}
        </>
      ) : (
        <View style={s.habitat}>
          <Text style={styles.body}>
            {loading
              ? tr('Loading guide…')
              : error
                ? tr('The guide could not be loaded.')
                : tr('This guide is unavailable.')}
          </Text>
          {!loading && <SmallButton label={tr('Retry guide')} onPress={retry} />}
        </View>
      )}
    </DetailPage>
  );
}
const s = StyleSheet.create({
  cover: {
    minHeight: 178,
    justifyContent: 'flex-end',
    borderRadius: 15,
    overflow: 'hidden',
    backgroundColor: '#d8eef4',
  },
  caption: {
    backgroundColor: 'rgba(7,37,48,0.75)',
    paddingVertical: 9,
    paddingHorizontal: 14,
  },
  coverTitle: { fontFamily: 'AfacadFlux_700Bold', fontSize: 25, color: '#fff' },
  coverText: {
    fontFamily: 'AfacadFlux_400Regular',
    fontSize: 16,
    color: '#fff',
  },
  bottle: {
    backgroundColor: '#fec32d',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottleIcon: { width: 104, height: 108 },
  eyebrow: {
    color: '#365d6f',
    fontSize: 14,
    fontFamily: 'AfacadFlux_600SemiBold',
  },
  title: { fontSize: 25, fontFamily: 'AfacadFlux_700Bold', color: '#091727' },
  habitat: {
    backgroundColor: '#eff8fa',
    padding: 15,
    borderRadius: 14,
    gap: 4,
  },
  row: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'flex-start',
    padding: 13,
    borderRadius: 14,
    borderColor: '#d9e4e9',
    borderWidth: 1,
    backgroundColor: '#fff',
  },
  selected: { backgroundColor: '#effaf7', borderColor: '#78b5a1' },
  copy: { flex: 1, minWidth: 0, gap: 2 },
  number: {
    width: 30,
    height: 30,
    backgroundColor: '#e2f4f7',
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checked: { backgroundColor: '#c4ebda' },
  numberLabel: {
    fontFamily: 'AfacadFlux_700Bold',
    color: '#205e71',
    fontSize: 16,
  },
  tools: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tool: {
    minHeight: 44,
    borderRadius: 14,
    backgroundColor: '#eef8fa',
    paddingHorizontal: 14,
    justifyContent: 'center',
  },
  toolText: {
    fontFamily: 'AfacadFlux_600SemiBold',
    color: '#08677e',
    fontSize: 16,
  },
  primary: {
    paddingVertical: 12,
    minHeight: 48,
    borderRadius: 14,
    backgroundColor: '#087b94',
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryText: {
    paddingHorizontal: 8,
    textAlign: 'center',
    color: '#fff',
    fontSize: 17,
    fontFamily: 'AfacadFlux_700Bold',
  },
});
