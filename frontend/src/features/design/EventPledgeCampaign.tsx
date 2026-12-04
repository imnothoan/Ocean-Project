import { campaignTitle } from './donations';
import { tr } from '../../i18n/messages';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { DetailPage as CampaignPage } from './DetailPage';
import { styles, useLiveData } from './live';

export function EventCampaignOptions({
  value,
  onChange,
}: {
  value: string;
  onChange: (id: string) => void;
}) {
  const { data, loading } = useLiveData();
  function option(id: string, label: string, detail?: string) {
    const checked = value === id;
    return (
      <Pressable
        key={id}
        accessibilityRole="radio"
        accessibilityLabel={label}
        aria-checked={checked}
        accessibilityState={{ checked }}
        onPress={() => onChange(id)}
        style={[s.choice, checked && s.active]}
      >
        <View style={[s.radio, checked && s.checked]}>{checked && <View style={s.dot} />}</View>
        <View style={s.copy}>
          <Text style={styles.title}>{label}</Text>
          {!!detail && <Text style={styles.body}>{detail}</Text>}
        </View>
      </Pressable>
    );
  }
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={tr('Pledge campaign')} style={s.copy}>
      {option('', tr('No campaign'))}
      {data.campaigns.map((campaign) => option(campaign.id, campaignTitle(campaign), campaign.organizer))}
      {loading && <Text style={styles.body}>{tr('Loading campaigns…')}</Text>}
      {!loading && !!value && !data.campaigns.some((campaign) => campaign.id === value) && (
        <Text style={styles.body}>
          {tr('The linked campaign is unavailable. You can choose another campaign.')}
        </Text>
      )}
    </View>
  );
}

export function EventPledgeStep() {
  const { c } = useLiveData();
  return (
    <CampaignPage title={tr('Create event')}>
      <Text style={s.step}>{tr('Step 3 of 4')}</Text>
      <View style={s.track}>
        <View style={s.fill} />
      </View>
      <Text accessibilityRole="header" style={s.title}>
        {tr('Link a pledge campaign')}
      </Text>
      <Text style={styles.body}>
        {tr(
          'Choose a campaign if participants can pledge support for this event. A pledge records their intention to contribute.',
        )}
      </Text>
      <EventCampaignOptions
        value={c.values.eventCampaign || ''}
        onChange={(id) => c.setValue('eventCampaign', id)}
      />
      <Pressable
        testID="708:703"
        accessibilityRole="button"
        onPress={() => c.go('700:264')}
        style={s.next}
      >
        <Text style={s.nextText}>{tr('Continue')}</Text>
      </Pressable>
      <Pressable
        testID="708:705"
        accessibilityRole="button"
        onPress={() => {
          c.setValue('eventCampaign', '');
          c.go('700:264');
        }}
        style={s.skip}
      >
        <Text style={s.skipText}>{tr('Skip')}</Text>
      </Pressable>
    </CampaignPage>
  );
}
const s = StyleSheet.create({
  copy: { gap: 7, flexShrink: 1 },
  step: { ...styles.title, marginTop: 8 },
  track: { height: 4, backgroundColor: '#dae7e9', borderRadius: 2 },
  fill: { height: 4, width: '75%', backgroundColor: '#76d0c1', borderRadius: 2 },
  title: { ...styles.heading, fontSize: 25 },
  choice: { ...styles.row, flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56 },
  active: { borderColor: '#05829b', backgroundColor: '#edf9fa' },
  radio: {
    width: 21,
    height: 21,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: '#829a9f',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checked: { borderColor: '#06788b' },
  dot: { width: 11, height: 11, borderRadius: 6, backgroundColor: '#06788b' },
  next: {
    minHeight: 48,
    borderRadius: 16,
    padding: 10,
    marginTop: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#43c4d6',
  },
  nextText: { ...styles.title, color: '#083842' },
  skip: { minHeight: 44, justifyContent: 'center', alignItems: 'center' },
  skipText: { ...styles.title, color: '#106579' },
});
