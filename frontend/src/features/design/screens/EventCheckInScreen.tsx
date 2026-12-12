import { StyleSheet, Text, TextInput } from 'react-native';
import { tr } from '../../../i18n/messages';
import { CheckInScanner } from '../CheckInTools';
import { Frame } from '../components';
import { FormSubmit } from '../FormSubmit';
import { FlowSection, styles, useLiveData } from '../live';

// Figma 258:1135. Preserve the scanner and manual code paths on short screens.
export function EventCheckInScreen() {
  const { c } = useLiveData();
  const { labels, fields, actions } = c.binding;
  const code = fields['258:1146'];
  return (
    <Frame
      toolbar={{ title: 'Check-in', backId: '258:1150' }}
      id="258:1135"
      width={393}
      height={852}
      background="#fff"
      bottomControls={
        <FormSubmit id="258:1139" label={tr('Submit')} onPress={actions['258:1139']} />
      }
    >
      <FlowSection top={132}>
        <Text accessibilityRole="header" style={s.title}>
          {labels['258:1137']}
        </Text>
        <Text style={[styles.body, s.date]}>{labels['258:1138']}</Text>
        <CheckInScanner />
        <Text style={styles.title}>{tr('Check-in code')}</Text>
        <TextInput
          testID="258:1146"
          accessibilityLabel={code.placeholder}
          placeholder={code.placeholder}
          placeholderTextColor="#526d7d"
          value={code.value}
          onChangeText={code.update}
          autoCorrect={false}
          autoCapitalize="none"
          spellCheck={false}
          returnKeyType="done"
          style={s.input}
        />
        <Text style={styles.body}>
          {tr(
            'Enter the check-in code to receive your certificate at the end of this event ',
          ).trim()}
        </Text>
      </FlowSection>
    </Frame>
  );
}

const s = StyleSheet.create({
  title: {
    fontFamily: 'AfacadFlux_700Bold',
    textAlign: 'center',
    color: '#102e42',
    fontSize: 25,
    lineHeight: 29,
  },
  date: { textAlign: 'center' },
  input: {
    minHeight: 50,
    fontSize: 17,
    fontFamily: 'AfacadFlux_500Medium',
    color: '#102e42',
    borderRadius: 14,
    borderColor: '#78b7c7',
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
});
