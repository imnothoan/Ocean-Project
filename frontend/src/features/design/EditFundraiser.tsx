import { useEffect } from 'react';
import { Pressable, Text, View } from 'react-native';
import { tr } from '../../i18n/messages';
import { k } from './EventFormKit';
import { loadFundraiser } from './fundraiserApi';
import { f, FundraiserFields } from './FundraiserKit';
import { styles, useLiveData } from './live';
import { editFundKeys, groupedVnd } from './vietqr';

// Edit event: the donation account. Loads the saved account once per opening of the form
// (`editFundLoaded`) and fills the draft fields from it; save() in events.ts sends the change.
export function EditFundraiser({ eventId }: { eventId: string }) {
  const { c } = useLiveData();
  const v = c.values;
  const loaded = v.editFundLoaded === eventId;
  useEffect(() => {
    if (loaded) return;
    let active = true;
    loadFundraiser(eventId).then(({ data, error }) => {
      if (!active || error) return;
      const saved = data?.fundraiser;
      c.setValue('editFundBank', saved?.bank_bin ?? '');
      c.setValue('editFundAccount', saved?.account_number ?? '');
      c.setValue('editFundName', saved?.account_name ?? '');
      c.setValue('editFundGoal', saved?.goal_vnd ? groupedVnd(String(saved.goal_vnd)) : '');
      c.setValue('editFundStored', saved ? 'yes' : '');
      c.setValue('editFundLoaded', eventId);
    });
    return () => {
      active = false;
    };
  }, [eventId, loaded]);
  const blank = editFundKeys.every((key) => !(v[key] ?? '').trim());
  return (
    <View style={{ gap: 10 }}>
      <Text style={k.label}>{tr('Donation campaign')}</Text>
      {!loaded ? (
        <Text style={styles.body}>{tr('Loading donation account…')}</Text>
      ) : (
        <>
          <Text style={styles.body}>
            {tr('Leave every field blank to turn donations off. Donations already recorded are kept.')}
          </Text>
          <FundraiserFields prefix="editFund" />
          {!blank && (
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                for (const key of editFundKeys) c.setValue(key, '');
              }}
              hitSlop={8}
            >
              <Text style={f.link}>{tr('Turn off donations')}</Text>
            </Pressable>
          )}
        </>
      )}
    </View>
  );
}
