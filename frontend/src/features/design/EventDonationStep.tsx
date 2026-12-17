import { Pressable, StyleSheet, Text, View } from 'react-native';
import { tr } from '../../i18n/messages';
import { DetailPage } from './DetailPage';
import { k, StepHeader } from './EventFormKit';
import { alertStep } from './eventSteps';
import { FundraiserFields } from './FundraiserKit';
import { useLiveData } from './live';

export const fundDraftKeys = ['fundBank', 'fundAccount', 'fundName', 'fundGoal'];

// Figma 708:684 · Create Event · Step 3 · Create a Donation Campaign.
// The organizer types their own bank account; the app makes the VietQR code from it.
export function EventDonationStep() {
  const { c } = useLiveData();
  return (
    <DetailPage
      title={tr('Create event')}
      back={() => c.go('258:1279')}
      header={<StepHeader step={3} title={tr('Create a Donation Campaign')} />}
      bottomControls={
        <View style={k.footer}>
          <Pressable
            testID="708:703"
            accessibilityRole="button"
            onPress={() => {
              if (alertStep(3, c.values)) c.go('700:264');
            }}
            style={s.next}
          >
            <Text style={k.pinnedText}>{tr('Continue')}</Text>
          </Pressable>
          <Pressable
            testID="708:705"
            accessibilityRole="button"
            onPress={() => {
              for (const key of fundDraftKeys) c.setValue(key, '');
              c.go('700:264');
            }}
            style={s.skip}
          >
            <Text style={s.skipText}>{tr('Skip')}</Text>
          </Pressable>
        </View>
      }
    >
      <FundraiserFields prefix="fund" />
    </DetailPage>
  );
}

const s = StyleSheet.create({
  next: { minHeight: 50, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: '#43c4d6' },
  skip: {
    marginTop: 8,
    minHeight: 46,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#43c4d6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  skipText: { fontSize: 17, fontFamily: 'AfacadFlux_700Bold', color: '#1e9fb3' },
});
