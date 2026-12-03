import { tr } from '../../../i18n/messages';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Artwork, Copy, Frame, Link, Surface } from '../components';
import { FlowSection, styles, useLiveData } from '../live';

const measurements = [
  ['1356:3038', 'Waste collected (kg)', require('../../../../assets/figma/mobile/7469e.svg')],
  ['1356:3041', 'Recyclable waste (kg)', require('../../../../assets/figma/mobile/3f90f.svg')],
  ['recap-participants', 'Participants counted', require('../../../../assets/figma/mobile/eee46.svg')],
  ['recap-area', 'Area restored (m²)', require('../../../../assets/figma/mobile/61238.svg')],
] as const;

// Figma 1356:310 · Posting Event Recap
export function PostingEventRecapScreen() {
  const { c, data, loading } = useLiveData();
  const { labels, fields, actions, images } = c.binding;
  const event = data.events.find((row) => row.id === c.values.eventId);
  const body = fields['1356:3014'];
  return (
    <Frame id="1356:310" width={393} height={852} background="#fff">
      <Surface node="1356:312" box={[112, 69, 169, 43]} fill="#a5e0f2" radius={20} />
      <Artwork
        node="1356:313"
        box={[25, 69, 43, 43]}
        source={require('../../../../assets/figma/mobile/5110e.svg')}
      />
      <Copy
        node="1356:319"
        box={[112, 76, 169, 29]}
        text="Post Event Recap"
        typeStyle={{
          fontFamily: 'AfacadFlux_700Bold',
          fontSize: 20,
          color: '#3f596b',
          textAlign: 'center',
        }}
      />
      <Link node="1356:313" box={[25, 69, 43, 43]} to="back" label="Back" />
      <FlowSection top={137}>
        <Text accessibilityRole="header" style={s.title}>
          {event?.title || (loading ? tr('Loading event…') : tr('Choose an event'))}
        </Text>
        {event && event.owner_id === c.user?.id ? (
          <>
            <Text style={s.subtitle}>
              {[
                labels['1356:2959'],
                event.duration_minutes ? event.duration_minutes + ' min planned' : '',
              ]
                .filter(Boolean)
                .join(' · ')}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={
                images['1356:3009'] ? tr('Replace recap photo') : tr('Add a recap photo')
              }
              testID="1356:3009"
              style={s.photo}
              onPress={actions['1356:3009']}
            >
              {images['1356:3009'] ? (
                <Image
                  source={{ uri: images['1356:3009'] }}
                  contentFit="cover"
                  style={StyleSheet.absoluteFill}
                />
              ) : (
                <>
                  <Image
                    accessible={false}
                    source={require('../../../../assets/figma/mobile/acc64.svg')}
                    style={s.photoIcon}
                    contentFit="contain"
                  />
                  <Text style={s.photoLabel}>{tr('Add a recap photo')}</Text>
                  <Text style={s.subtitle}>{tr('Up to 10 MB')}</Text>
                </>
              )}
            </Pressable>
            <View style={s.notes}>
              <Text style={styles.title}>{tr('Event memories')}</Text>
              <TextInput
                testID="1356:3014"
                accessibilityLabel={tr('Write your recap')}
                multiline
                maxLength={1000}
                style={s.body}
                placeholder={tr('What happened at the cleanup?')}
                placeholderTextColor="#526d79"
                value={body.value}
                onChangeText={body.update}
              />
              <Text style={s.counter}>{labels['1356:3016']}</Text>
            </View>
            <Text accessibilityRole="header" style={styles.heading}>
              {tr('Field measurements')}
            </Text>
            <Text style={styles.body}>
              {tr('Fill in the readings your team recorded. Leave other fields empty.')}
            </Text>
            <View style={s.grid}>
              {measurements.map(([id, label, icon]) => (
                <View key={id} style={s.card}>
                  <Image accessible={false} source={icon} style={s.metricIcon} contentFit="contain" />
                  <Text style={s.measureLabel}>{label}</Text>
                  <TextInput
                    testID={id}
                    accessibilityLabel={label}
                    value={fields[id].value}
                    onChangeText={fields[id].update}
                    keyboardType={id === 'recap-participants' ? 'number-pad' : 'decimal-pad'}
                    style={s.number}
                    placeholder="—"
                    placeholderTextColor="#526d79"
                  />
                </View>
              ))}
            </View>
            <Pressable
              accessibilityRole="button"
              testID="1356:344"
              onPress={actions['1356:344']}
              style={s.publish}
            >
              <Text style={s.publishLabel}>{tr('Publish recap')}</Text>
            </Pressable>
          </>
        ) : (
          !loading && (
            <Pressable accessibilityRole="button" onPress={() => c.go('564:290')} style={s.publish}>
              <Text style={s.publishLabel}>{tr('My organized events')}</Text>
            </Pressable>
          )
        )}
      </FlowSection>
    </Frame>
  );
}
const s = StyleSheet.create({
  title: {
    fontSize: 26,
    lineHeight: 31,
    fontFamily: 'AfacadFlux_700Bold',
    color: '#202b31',
    textAlign: 'center',
  },
  subtitle: { fontSize: 15, fontFamily: 'AfacadFlux_400Regular', color: '#506471', textAlign: 'center' },
  photo: {
    height: 168,
    borderRadius: 16,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#3099a8',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    marginVertical: 5,
  },
  photoIcon: { width: 50, height: 44 },
  photoLabel: { fontSize: 17, fontFamily: 'AfacadFlux_600SemiBold', color: '#08758e' },
  notes: {
    borderWidth: 1,
    borderColor: '#c9dbe2',
    borderRadius: 13,
    padding: 12,
    backgroundColor: '#edfbff',
  },
  body: {
    minHeight: 88,
    textAlignVertical: 'top',
    fontSize: 16,
    fontFamily: 'AfacadFlux_400Regular',
    color: '#213e51',
    paddingVertical: 8,
  },
  counter: { fontSize: 14, fontFamily: 'AfacadFlux_400Regular', color: '#526d79', textAlign: 'right' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  card: {
    flexGrow: 1,
    flexBasis: '45%',
    minWidth: 115,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: '#70bbbf',
    padding: 10,
    gap: 6,
    backgroundColor: '#ccf1e5',
    alignItems: 'center',
  },
  metricIcon: { width: 28, height: 28 },
  measureLabel: {
    fontSize: 15,
    textAlign: 'center',
    fontFamily: 'AfacadFlux_600SemiBold',
    color: '#315760',
  },
  number: {
    alignSelf: 'stretch',
    minHeight: 44,
    textAlign: 'center',
    borderRadius: 10,
    padding: 6,
    backgroundColor: '#fff',
    fontSize: 17,
    color: '#203e50',
    fontFamily: 'AfacadFlux_500Medium',
  },
  publish: {
    borderRadius: 14,
    minHeight: 50,
    padding: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#43c4d6',
    marginVertical: 10,
  },
  publishLabel: { fontSize: 18, fontFamily: 'AfacadFlux_700Bold', color: '#093944' },
});
