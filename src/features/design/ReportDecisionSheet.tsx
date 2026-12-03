import { tr } from '../../i18n/messages';
import { useState } from 'react';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { supabase } from '../../lib/supabase';
import { SlidingSheet } from './SlidingSheet';
import { styles, useLiveData } from './live';
import { result } from './workflow';

const reasons = [
  { label: 'Incorrect location', icon: require('../../../assets/figma/mobile/b75cf.svg') },
  { label: 'Already cleaned', icon: require('../../../assets/figma/mobile/79aec.svg') },
  { label: 'Spam or incorrect report', icon: require('../../../assets/figma/mobile/b75cf.svg') },
  { label: 'Unclear photo', icon: require('../../../assets/figma/mobile/fb5c3.svg') },
];

export function ReportDecisionSheet({ reject = false }: { reject?: boolean }) {
  const { c, data, loading } = useLiveData();
  const report = data.reports.find((row) => row.id === c.values.reportId);
  const [reason, setReason] = useState('');
  const resolve = report?.status === 'reviewing';
  const pending = report?.status === 'submitted' || resolve;
  const title = reject ? 'Reject report' : resolve ? 'Resolve report' : 'Accept report';
  const canSave = !!report && pending && (!reject || !!reason);
  function submit() {
    if (!canSave || !report) return;
    c.run(async () => {
      result(
        await supabase.rpc('review_report', {
          target: report.id,
          expected_status: tr(report.status),
          next_status: reject ? 'rejected' : resolve ? 'resolved' : 'reviewing',
          reason: reject ? reason : '',
        }),
      );
      c.refresh();
      c.go('292:4022');
    }, true);
  }
  return (
    <SlidingSheet
      id={reject ? '689:426' : '689:327'}
      title={title}
      edge="bottom"
      onClose={c.back}
      footer={(dismiss) => (
        <View style={s.actions}>
          <Pressable accessibilityRole="button" onPress={() => dismiss()} style={[s.button, s.cancel]}>
            <Text style={s.label}>{tr('Cancel')}</Text>
          </Pressable>
          {pending && (
            <Pressable
              accessibilityRole="button"
              disabled={!canSave}
              accessibilityState={{ disabled: !canSave }}
              testID={reject ? '689:475' : '689:379'}
              onPress={submit}
              style={[s.button, reject ? s.reject : s.approve, !canSave && s.disabled]}
            >
              <Text style={[s.label, s.light]}>
                {reject ? tr('Reject report') : resolve ? tr('Resolve report') : tr('Confirm')}
              </Text>
            </Pressable>
          )}
        </View>
      )}
    >
      {() => (
        <View style={s.body}>
          {report ? (
            <>
              <View style={styles.row}>
                <Text style={styles.title}>{report.title}</Text>
                <Text style={styles.body}>{report.location}</Text>
              </View>
              {pending ? (
                <>
                  <Text style={styles.body}>
                    {reject
                      ? tr('Choose the reason the reporter will receive.')
                      : resolve
                        ? tr('Mark the issue as resolved and notify the reporter.')
                        : tr('Move this report into review and notify the reporter.')}
                  </Text>
                  {reject &&
                    reasons.map((option) => {
                      const checked = reason === option.label;
                      return (
                        <Pressable
                          key={option.label}
                          accessibilityRole="radio"
                          aria-checked={checked}
                          accessibilityLabel={tr(option.label)}
                          onPress={() => setReason(option.label)}
                          style={[s.reason, checked && s.picked]}
                        >
                          <Image source={option.icon} style={s.icon} />
                          <Text style={styles.title}>{tr(option.label)}</Text>
                        </Pressable>
                      );
                    })}
                </>
              ) : (
                <Text style={styles.body}>
                  {tr('This report has already been {status}.', { status: tr(report.status) })}
                </Text>
              )}
            </>
          ) : (
            <Text style={styles.body}>
              {loading
                ? tr('Loading report…')
                : tr('Choose a report from the review queue to make a decision.')}
            </Text>
          )}
        </View>
      )}
    </SlidingSheet>
  );
}
const s = StyleSheet.create({
  body: { gap: 10 },
  actions: { flexDirection: 'row', gap: 8 },
  button: {
    flex: 1,
    minHeight: 46,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    padding: 9,
  },
  cancel: { backgroundColor: '#edf4f6' },
  reject: { backgroundColor: '#a64037' },
  approve: { backgroundColor: '#08798b' },
  label: { ...styles.title, textAlign: 'center' },
  light: { color: '#fff' },
  disabled: { opacity: 0.5 },
  reason: { ...styles.row, flexDirection: 'row', alignItems: 'center', gap: 12 },
  picked: { borderColor: '#a64037', backgroundColor: '#fff2ed' },
  icon: { width: 20, height: 20 },
});
