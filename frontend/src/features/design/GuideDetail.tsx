import { tr } from '../../i18n/messages';
import { Image } from 'expo-image';
import { Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Cover, foam, v } from './CitizenKit';
import { k, Primary } from './CommunityKit';
import { colors } from '../../theme/tokens';
import { ActionGroup, beach } from './GuideCatalog';
import { DetailPage } from './DetailPage';
import { SmallButton, styles, useLiveData } from './live';
import { startFieldReport } from './reportDraft';
import { shareText } from './share';
import { useGuides, type Kind } from './useGuides';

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
              <Text style={k.strong}>{tr(title)}</Text>
              <Text style={s.step}>{tr(description)}</Text>
            </View>
          </>
        );
        if (kind === 'tips')
          return (
            <View key={title} style={{ gap: 5, marginTop: 12 }}>
              <Text style={v.sub}>{tr(title)}</Text>
              <Text style={s.body}>{tr(description)}</Text>
            </View>
          );
        return waste ? (
          <Pressable
            key={title}
            testID={'recycling-step-' + (index + 1)}
            accessibilityRole="checkbox"
            accessibilityLabel={tr(title)}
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
export function BottleArt() {
  return (
    <View style={[k.center, s.bottle]}>
      <Image
        source={require('../../../assets/figma/mobile/ce3a2.svg')}
        contentFit="contain"
        style={{ width: 43, height: 105 }}
        accessible={false}
      />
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
    <DetailPage padding={20} title={tr(label)}>
      {entry ? (
        <>
          {waste ? (
            <>
              <BottleArt />
              <View style={[k.row, { marginVertical: 8, flexWrap: 'wrap' }]}>
                <Text style={[s.hint, { backgroundColor: '#E4F7F1', color: '#04715F' }]}>
                  {tr('Recyclable PET')}
                </Text>
                <Text style={s.hint}>{tr('Keep dry')}</Text>
              </View>
              <Text accessibilityRole="header" style={v.head}>
                {tr('PET bottle')}
              </Text>
            </>
          ) : species ? (
            <>
              <Cover
                height={288}
                edge
                source={require('../../../assets/figma/mobile/88448.jpg')}
                title={entry.title}
                subtitle={entry.summary}
              />
              <Text accessibilityRole="header" style={s.section}>
                {tr('Did you know?')}
              </Text>
            </>
          ) : (
            <>
              <Image source={beach} contentFit="cover" style={s.beach} accessible={false} />
              <Text style={s.eyebrow}>
                {tr('Green living')} · {tr('1 min')}
              </Text>
              <Text accessibilityRole="header" style={v.head}>
                {tr('Less waste at the beach')}
              </Text>
            </>
          )}
          <Text style={s.body}>{entry.detail}</Text>
          {species && (
            <Text style={s.body}>
              {tr('Threats include bycatch, marine debris and damage to nesting habitat.')}
            </Text>
          )}
          {kind !== 'tips' && (
            <Text accessibilityRole="header" style={s.section}>
              {tr(waste ? 'Before recycling' : 'When you spot a turtle')}
            </Text>
          )}
          <Checklist kind={kind} />
          {kind === 'tips' && (
            <View style={{ gap: 6, marginVertical: 12 }}>
              <Text style={v.sub}>{tr('Before leaving the beach')}</Text>
              <Text style={s.body}>
                {tr(
                  'Look for bottle caps and wrappers where you sat. Keep recyclables separate. Alert the cleanup team if you find something sharp.',
                )}
              </Text>
            </View>
          )}
          {waste && (
            <Primary
              id="try-sorting"
              label={tr('Try sorting this bottle')}
              press={() => c.go('682:5716')}
            />
          )}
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
          {waste ? (
            <SmallButton label={tr('Find a recycling point')} onPress={primary} />
          ) : (
            <Primary
              id={species ? '274:352' : '682:5623'}
              press={primary}
              label={species ? tr('Report a wildlife sighting') : c.binding.labels['682:5623']}
            />
          )}
          {species && <ActionGroup wildlife />}
          {species && (
            <SmallButton label={tr('Explore more species')} onPress={() => c.go('272:204')} />
          )}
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
  bottle: { backgroundColor: '#FFC638', borderRadius: 20, height: 169 },
  beach: { marginHorizontal: -20, height: 200, marginBottom: 6, backgroundColor: foam },
  section: { ...v.sub, marginTop: 16, marginBottom: 4 },
  hint: {
    ...k.link,
    paddingVertical: 5,
    paddingHorizontal: 20,
    borderRadius: 18,
    backgroundColor: foam,
  },
  eyebrow: { ...k.link, fontSize: 15, textTransform: 'uppercase' },
  body: { ...v.body, color: colors.ink, marginTop: 6 },
  step: { ...k.meta, fontSize: 16, lineHeight: 21 },
  habitat: { padding: 15, gap: 4 },
  row: { flexDirection: 'row', gap: 11, alignItems: 'flex-start', minHeight: 54, paddingTop: 6 },
  selected: { backgroundColor: '#f3fbf8', borderRadius: 14 },
  copy: {
    flex: 1,
    minWidth: 0,
    gap: 5,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  number: {
    width: 36,
    height: 36,
    backgroundColor: foam,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checked: { backgroundColor: '#b6efdc' },
  numberLabel: { ...k.strong, color: colors.primary },
  tools: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tool: {
    flex: 1,
    minHeight: 44,
    borderRadius: 22,
    backgroundColor: foam,
    paddingHorizontal: 8,
    justifyContent: 'center',
  },
  toolText: { ...k.link, textAlign: 'center' },
});
