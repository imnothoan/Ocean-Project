import { Pressable, StyleSheet, Text, View } from 'react-native';
import { tr } from '../../i18n/messages';
import { alertStep, stepFrames } from './eventSteps';
import { useLiveData } from './live';

// Shared pieces of the create-event steps, matching the Edit event screen.

// One segment per step; the segments up to the current step are filled. Tapping an earlier segment
// goes back to that step. Going forward needs every step before the target to be filled in.
export function StepBar({ step, total = 4 }: { step: number; total?: number }) {
  const { c } = useLiveData();
  function jump(target: number) {
    if (target === step) return;
    if (target < step) return c.go(stepFrames[target - 1]);
    for (let s = step; s < target; s++) if (!alertStep(s, c.values)) return;
    c.go(stepFrames[target - 1]);
  }
  return (
    <>
      {/* The "Step x of y" line is gone, but its space stays so nothing below moves. */}
      <Text accessible={false} importantForAccessibility="no-hide-descendants" style={[k.label, { opacity: 0 }]}>
        {tr('Step {step} of {total}', { step, total })}
      </Text>
      <View accessibilityRole="progressbar" style={k.steps}>
        {Array.from({ length: total }, (_, i) => (
          <Pressable
            key={i}
            accessibilityRole="button"
            accessibilityLabel={tr('Step {step} of {total}', { step: i + 1, total })}
            accessibilityState={{ selected: i + 1 === step }}
            onPress={() => jump(i + 1)}
            hitSlop={{ top: 12, bottom: 12 }}
            style={k.tap}
          >
            <View style={[k.segment, i < step && k.done]} />
          </Pressable>
        ))}
      </View>
    </>
  );
}

// Progress and the step's heading stay fixed above the scrolling form.
export function StepHeader({ step, title }: { step: number; title: string }) {
  return (
    <View style={k.header}>
      <StepBar step={step} />
      <Text accessibilityRole="header" style={k.title}>
        {title}
      </Text>
    </View>
  );
}

// The primary action pinned where the tab bar used to be.
export function PinnedAction({
  label,
  onPress,
  testID,
}: {
  label: string;
  onPress?: () => void;
  testID?: string;
}) {
  return (
    <View style={k.footer}>
      <Pressable testID={testID} accessibilityRole="button" onPress={onPress} style={k.pinned}>
        <Text style={k.pinnedText}>{label}</Text>
      </Pressable>
    </View>
  );
}

export const k = StyleSheet.create({
  label: { fontSize: 17, fontFamily: 'AfacadFlux_600SemiBold', color: '#314e5b' },
  title: { fontSize: 24, fontFamily: 'AfacadFlux_700Bold', color: '#152a34' },
  body: { fontSize: 15, lineHeight: 20, fontFamily: 'AfacadFlux_400Regular', color: '#49606a' },
  field: {
    minHeight: 48,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#cbdbdf',
    borderRadius: 10,
    backgroundColor: '#edfbff',
    fontSize: 17,
    color: '#1c3540',
    fontFamily: 'AfacadFlux_400Regular',
  },
  notes: { minHeight: 90, textAlignVertical: 'top' },
  wide: {
    flex: 1,
    minWidth: 0,
    minHeight: 44,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 22,
    backgroundColor: '#edfbff',
  },
  wideOn: { backgroundColor: '#43c4d6' },
  wideLabel: { fontFamily: 'AfacadFlux_600SemiBold', fontSize: 15, lineHeight: 20, color: '#075e74', textAlign: 'center' },
  wideLabelOn: { color: '#fff' },
  header: { width: '100%', maxWidth: 600, alignSelf: 'center', paddingHorizontal: 20, paddingTop: 10, gap: 8, backgroundColor: '#fff' },
  steps: { flexDirection: 'row', gap: 6 },
  tap: { flex: 1, justifyContent: 'center' },
  segment: { height: 4, borderRadius: 2, backgroundColor: '#d9e1e4' },
  done: { backgroundColor: '#43c4d6' },
  footer: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 12, backgroundColor: '#fff' },
  pinned: { minHeight: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center', backgroundColor: '#43c4d6' },
  pinnedText: { color: '#fff', fontSize: 18, fontFamily: 'AfacadFlux_700Bold' },
});
