import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { tr } from '../../../i18n/messages';
import { Frame } from '../components';
import { FlowSection, useLiveData } from '../live';

const enjoyed = ['Organization', 'Teamwork', 'Impact'];
const again = ['Definitely', 'Maybe', 'Next time'];
const star = 'M12 2.8l2.8 5.8 6.4.9-4.6 4.5 1.1 6.3L12 17.3 6.3 20.3l1.1-6.3L2.8 9.5l6.4-.9L12 2.8Z';

// Figma 258:1500 · Event Feedback. Submit stays pinned where the tab bar used to be.
export function EventFeedbackScreen() {
  const { c } = useLiveData();
  const v = c.values;
  const rating = Number(v.rating) || 0;
  const note = c.binding.fields['258:1513'];
  const choice = (key: 'enjoyed' | 'again', options: string[]) => (
    <View style={s.chips}>
      {options.map((name) => {
        const selected = v[key] === name;
        return (
          <Pressable
            key={name}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            onPress={() => c.setValue(key, name)}
            style={[s.chip, selected && s.chipOn]}
          >
            <Text style={[s.chipLabel, selected && s.chipLabelOn]}>{tr(name)}</Text>
          </Pressable>
        );
      })}
    </View>
  );
  return (
    <Frame
      toolbar={{ title: 'Event Feedback', backId: '258:1525' }}
      id="258:1500"
      width={393}
      height={852}
      background="#ffffff"
      bottomControls={
        <View style={s.footer}>
          <Pressable
            testID="258:1522"
            accessibilityRole="button"
            onPress={() => c.binding.actions['258:1522']?.()}
            style={s.submit}
          >
            <Text style={s.submitLabel}>{tr('Submit feedback')}</Text>
          </Pressable>
        </View>
      }
    >
      <FlowSection top={128}>
        {rating ? (
          // The old "Your rating" line is gone, but its space stays so nothing below moves.
          <Text accessible={false} importantForAccessibility="no-hide-descendants" style={[s.title, { opacity: 0 }]}>
            {tr('Your rating: {rating}/5', { rating })}
          </Text>
        ) : (
          <Text accessibilityRole="header" style={s.title}>
            {tr('How was your cleanup experience?')}
          </Text>
        )}
        <Text style={s.sub}>{tr('Your feedback helps our community improve.')}</Text>
        <View style={s.stars}>
          {[1, 2, 3, 4, 5].map((n) => (
            <Pressable
              key={n}
              accessibilityRole="button"
              accessibilityLabel={tr('Rate {value} of 5', { value: n })}
              accessibilityState={{ selected: n <= rating }}
              onPress={() => c.setValue('rating', String(n))}
              hitSlop={4}
            >
              <Svg width={38} height={38} viewBox="0 0 24 24">
                <Path d={star} fill={n <= rating ? '#fdbd4a' : '#e1e7ea'} stroke={n <= rating ? '#fdbd4a' : '#e1e7ea'} strokeWidth={1.2} strokeLinejoin="round" />
              </Svg>
            </Pressable>
          ))}
        </View>
        <Text style={s.section}>{tr('What did you enjoy most?')}</Text>
        {choice('enjoyed', enjoyed)}
        <Text style={s.section}>{tr('Share more thoughts')}</Text>
        {note && (
          <TextInput
            accessibilityLabel={tr('Share more thoughts')}
            placeholder={note.placeholder}
            placeholderTextColor="#a3aeb4"
            value={note.value}
            onChangeText={note.update}
            multiline
            textAlignVertical="top"
            style={s.note}
          />
        )}
        <Text style={s.section}>{tr('Would you join us again?')}</Text>
        {choice('again', again)}
      </FlowSection>
    </Frame>
  );
}

const bold = 'AfacadFlux_700Bold';
const s = StyleSheet.create({
  title: { fontFamily: bold, fontSize: 24, lineHeight: 29, color: '#202326', textAlign: 'center' },
  sub: { fontFamily: 'AfacadFlux_400Regular', fontSize: 16, color: '#73787d', textAlign: 'center' },
  stars: { flexDirection: 'row', justifyContent: 'center', gap: 10, marginVertical: 8 },
  section: { fontFamily: bold, fontSize: 18, lineHeight: 23, color: '#202326', marginTop: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 36, paddingHorizontal: 14, justifyContent: 'center', borderRadius: 18, backgroundColor: '#eef3f4' },
  chipOn: { backgroundColor: '#43c4d6' },
  chipLabel: { fontFamily: bold, fontSize: 15, color: '#3f596b' },
  chipLabelOn: { color: '#fff' },
  note: {
    minHeight: 120,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#cfdadf',
    fontFamily: 'AfacadFlux_400Regular',
    fontSize: 15,
    color: '#202326',
  },
  footer: { paddingHorizontal: 20, paddingTop: 8, backgroundColor: '#fff' },
  submit: { minHeight: 50, alignItems: 'center', justifyContent: 'center', borderRadius: 25, backgroundColor: '#43c4d6' },
  submitLabel: { color: '#fff', fontFamily: bold, fontSize: 18 },
});
