import { tr } from '../../i18n/messages';
import { ReportObservationTime } from './ReportObservationTime';
import { useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Image } from 'expo-image';
import { Keyboard, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { DetailPage } from './DetailPage';
import { styles, useLiveData } from './live';
import type { Photo } from './media';

const wasteTypes = [
  ['Plastic', '242:4882'],
  ['Fishing gear', '242:4891'],
  ['Oil / chemical', '242:4894'],
  ['Glass', '242:4897'],
  ['Metal', '242:4900'],
  ['Mixed', '242:4903'],
  ['Other', '242:4906'],
];

function Step({
  animal,
  review = false,
  stepNumber = 4,
  heading,
  children,
}: {
  animal?: boolean;
  review?: boolean;
  stepNumber?: number;
  heading: string;
  children: ReactNode;
}) {
  const total = animal ? 4 : 6;
  const step = review ? total : stepNumber;
  return (
    <DetailPage
      title={review ? (animal ? tr('Review sighting') : tr('Review report')) : tr('Report pollution')}
    >
      <View style={s.meta}>
        <Text style={s.caption}>{tr('STEP {step} / {total}', { step, total })}</Text>
        <Text style={s.caption}>{animal ? tr('RARE SPECIES') : tr('POLLUTION')}</Text>
      </View>
      <View style={s.track}>
        <View style={[s.fill, { width: `${(step / total) * 100}%` }]} />
      </View>
      <Text style={s.heading}>{heading}</Text>
      {children}
    </DetailPage>
  );
}
function Submit({ node, title }: { node: string; title: string }) {
  const { c } = useLiveData();
  return (
    <Pressable
      testID={node}
      accessibilityRole="button"
      onPress={c.binding.actions[node]}
      style={s.continue}
    >
      <Text style={s.continueText}>{title}</Text>
    </Pressable>
  );
}
export function ReportWasteStep() {
  const { c } = useLiveData();
  const selected = (c.values.waste || '').split('|').filter(Boolean);
  return (
    <Step heading={tr('What type of waste?')}>
      <Text style={styles.body}>{tr('Select one or more visible pollution types.')}</Text>
      <View style={s.chips}>
        {wasteTypes.map(([label, node]) => {
          const checked = selected.includes(label);
          return (
            <Pressable
              key={node}
              testID={node}
              accessibilityRole="checkbox"
              aria-checked={checked}
              accessibilityLabel={tr(label)}
              onPress={() =>
                c.setValue(
                  'waste',
                  (checked ? selected.filter((w) => w !== label) : [...selected, label]).join('|'),
                )
              }
              style={[s.chip, checked && s.chosen]}
            >
              <Text style={[s.chipText, checked && s.chosenText]}>{tr(label)}</Text>
            </Pressable>
          );
        })}
      </View>
      <View style={s.note}>
        <Image source={require('../../../assets/figma/mobile/93212.svg')} style={s.icon} />
        <View style={s.copy}>
          <Text style={styles.title}>{tr('Help the reviewer')}</Text>
          <Text style={styles.body}>{tr('Describe other visible waste in the next step.')}</Text>
        </View>
      </View>
      <Submit node="242:4927" title={tr('Continue')} />
    </Step>
  );
}
export function ReportDetailsStep() {
  const { c } = useLiveData();
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const [editing, setEditing] = useState(false);
  const notes = c.values.observation || '';
  function done() {
    input.current?.blur();
    Keyboard.dismiss();
  }
  return (
    <Step stepNumber={5} heading={tr('Add more details')}>
      <Text style={styles.body}>{tr('Your description makes the report actionable.')}</Text>
      <View style={s.meta}>
        <Text style={s.caption}>{tr('WHAT DID YOU OBSERVE?')}</Text>
        {editing && (
          <Pressable
            testID="report-finish-notes"
            accessibilityLabel={tr('Done editing observation')}
            accessibilityRole="button"
            onPress={done}
            style={s.edit}
          >
            <Text style={s.link}>{tr('Done')}</Text>
          </Pressable>
        )}
      </View>
      <TextInput
        testID="242:4968"
        accessibilityLabel={tr('What did you observe?')}
        ref={input}
        value={notes}
        onChangeText={(v) => c.setValue('observation', v)}
        multiline
        maxLength={300}
        onFocus={() => setEditing(true)}
        onBlur={() => setEditing(false)}
        placeholder={tr('What did you see along the shoreline?')}
        placeholderTextColor="#637985"
        style={[s.field, s.multiline]}
      />
      <Text style={s.counter}>{notes.length} / 300</Text>
      <Text style={s.caption}>{tr('ESTIMATED AMOUNT')}</Text>
      <TextInput
        testID="242:4973"
        accessibilityLabel={tr('Estimated amount')}
        placeholder={tr('Optional')}
        value={c.values.reportAmount || ''}
        onChangeText={(v) => c.setValue('reportAmount', v)}
        returnKeyType="done"
        style={s.field}
      />
      <Text style={s.caption}>{tr('WHEN DID YOU NOTICE IT?')}</Text>
      <ReportObservationTime />
      <View style={s.note}>
        <Image source={require('../../../assets/figma/mobile/dc501.svg')} style={s.icon} />
        <View style={s.copy}>
          <Text style={styles.title}>{tr('Privacy reminder')}</Text>
          <Text style={styles.body}>{tr('Avoid names, phone numbers, or faces.')}</Text>
        </View>
      </View>
      <Submit node="242:4988" title={tr('Review report')} />
    </Step>
  );
}
export function ReportReviewStep({ animal = false }: { animal?: boolean }) {
  const { c } = useLiveData();
  const v = c.values;
  const photos: Photo[] = v.reportPhotos ? JSON.parse(v.reportPhotos) : [];
  const locationStep = animal ? '230:2121' : '230:1237';
  const rows = animal
    ? [
        ['Species', v.species && tr(v.species), '230:2029'],
        ['Location', v.reportLocation, locationStep],
        ['Observed', v.observedOn ? [v.observedOn, v.observedTime].filter(Boolean).join(' · ') : v.observedAt, locationStep],
        ['Behavior / notes', v.observation, locationStep],
      ]
    : [
        [
          'Waste',
          (v.waste || '')
            .split('|')
            .filter(Boolean)
            .map((item) => tr(item))
            .join(', '),
          '230:1285',
        ],
        ['Severity', v.severity && tr(v.severity), '230:1261'],
        ['Location', v.reportLocation, locationStep],
        ['Observation', v.observation, '230:1333'],
        ['Estimated amount', v.reportAmount, '230:1333'],
        ['Observed', v.observedOn ? [v.observedOn, v.observedTime].filter(Boolean).join(' · ') : v.observedAt, '230:1333'],
      ];
  return (
    <Step
      animal={animal}
      review
      heading={animal ? tr('Review your sighting') : tr('Check before you submit')}
    >
      <Text style={styles.body}>{tr('Review all information for accuracy.')}</Text>
      <View style={styles.row}>
        <View style={s.meta}>
          <Text style={styles.title}>
            {tr('{length} {value} attached', {
              length: photos.length,
              value: photos.length === 1 ? tr('photo') : tr('photos'),
            })}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={tr('Edit photos')}
            onPress={() => c.go(animal ? '230:1356' : '230:1213')}
            style={s.edit}
          >
            <Text style={s.link}>{tr('Edit')}</Text>
          </Pressable>
        </View>
        {photos.length > 0 && (
          <View style={s.thumbs}>
            {photos.map((photo, index) => (
              <Image
                key={photo.uri + index}
                source={{ uri: photo.uri }}
                accessibilityLabel={tr('Attached photo {value}', { value: index + 1 })}
                style={s.thumb}
                contentFit="cover"
              />
            ))}
          </View>
        )}
      </View>
      <View style={s.details}>
        {rows.map(([label, value, frame]) => {
          if (
            !value &&
            (label === 'Behavior / notes' || label === 'Estimated amount' || label === 'Observed')
          )
            return null;
          return (
            <Pressable
              key={label}
              accessibilityRole="button"
              accessibilityLabel={tr('Edit {label}, {value}', {
                label: tr(label),
                value: value || tr('Add details'),
              })}
              onPress={() => c.go(frame!)}
              style={s.line}
            >
              <View style={s.copy}>
                <Text style={s.caption}>{tr(label)}</Text>
                <Text style={styles.title}>{value || tr('Add details')}</Text>
              </View>
              <Image source={require('../../../assets/figma/mobile/23a5d.svg')} style={s.chevron} />
            </Pressable>
          );
        })}
      </View>
      <View style={s.note}>
        <Image source={require('../../../assets/figma/mobile/dc501.svg')} style={s.icon} />
        <View style={s.copy}>
          <Text style={styles.title}>{animal ? tr('Conservation notice') : tr('Ready to submit')}</Text>
          <Text style={styles.body}>
            {v.shareMapPin === 'yes'
              ? tr(
                  'After review, the shared map can show an approximate pin. Your original photos stay private.',
                )
              : tr('A reviewer can check your report. Your photos and exact location stay private.')}
          </Text>
        </View>
      </View>
      <Submit
        node={animal ? '255:944' : '1253:3038'}
        title={animal ? tr('Submit sighting report') : tr('Submit pollution report')}
      />
    </Step>
  );
}
const s = StyleSheet.create({
  field: {
    ...styles.body,
    borderColor: '#b8ccd3',
    borderWidth: 1,
    borderRadius: 12,
    minHeight: 46,
    paddingHorizontal: 12,
    paddingVertical: 9,
    color: '#152d3b',
    fontSize: 16,
  },
  multiline: { minHeight: 118, textAlignVertical: 'top' },
  counter: { ...styles.body, textAlign: 'right' },
  meta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 7,
  },
  caption: { color: '#3f596b', fontFamily: 'AfacadFlux_600SemiBold', fontSize: 14 },
  track: { height: 5, borderRadius: 3, backgroundColor: '#e6f3f8' },
  fill: { height: 5, borderRadius: 3, backgroundColor: '#43c4d6' },
  heading: { ...styles.heading, marginTop: 5, fontSize: 24 },
  chips: { flexDirection: 'row', gap: 8, flexWrap: 'wrap', marginVertical: 6 },
  chip: {
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#bed2da',
    borderRadius: 23,
    paddingHorizontal: 16,
    paddingVertical: 7,
    backgroundColor: '#fff',
  },
  chosen: { backgroundColor: '#087b96', borderColor: '#087b96' },
  chipText: { ...styles.title, fontSize: 16, color: '#314e60' },
  chosenText: { color: '#fff' },
  note: {
    ...styles.row,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#eaf8fb',
    borderWidth: 0,
  },
  copy: { flex: 1, gap: 2 },
  icon: { width: 23, height: 23 },
  chevron: { width: 16, height: 16 },
  continue: {
    marginVertical: 8,
    minHeight: 47,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#43c4d6',
    padding: 10,
  },
  continueText: { ...styles.title, color: '#123e49', textAlign: 'center' },
  thumbs: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  thumb: { width: '30%', aspectRatio: 1.2, borderRadius: 8 },
  edit: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 5 },
  link: { ...styles.title, color: '#07677d' },
  details: { borderColor: '#d8e5ec', borderWidth: 1, borderRadius: 13, paddingHorizontal: 14 },
  line: { minHeight: 50, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', gap: 8 },
});
