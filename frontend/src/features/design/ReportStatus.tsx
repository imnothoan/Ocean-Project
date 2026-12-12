import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { tr } from '../../i18n/messages';
import type { OceanReport } from '../../lib/services';

type Status = OceanReport['status'];
export const states = {
  submitted: {
    label: 'Pending review',
    ink: '#81500b',
    tint: '#fff1cd',
    icon: 'M12 7v5l3 2',
    hint: 'You can edit your report until a reviewer starts checking it.',
  },
  reviewing: {
    label: 'Under review',
    ink: '#145995',
    tint: '#e5f2ff',
    icon: 'M8 12h.2M12 12h.2M16 12h.2',
    hint: 'A reviewer is checking the details. You can still add photos or notes.',
  },
  resolved: {
    label: 'Resolved',
    ink: '#06654c',
    tint: '#d9f7ed',
    icon: 'M7.5 12l3 3 6-6',
    hint: 'The issue has been marked resolved.',
  },
  rejected: {
    label: 'Rejected',
    ink: '#992d43',
    tint: '#ffe9ed',
    icon: 'M9 9l6 6m0-6-6 6',
    hint: 'Check the review notes below before making a new report.',
  },
} as const;

// Listings can also contain events and observations. Only map report state codes.
export function statusLabel(status: string) {
  return tr(
    Object.prototype.hasOwnProperty.call(states, status) ? states[status as Status].label : status,
  );
}

export function StatusBadge({ status }: { status: Status }) {
  const { ink, tint, label, icon } = states[status];
  return (
    <View testID={'report-status-' + status} style={[s.badge, { backgroundColor: tint }]}>
      <Svg
        width={19}
        height={19}
        viewBox="0 0 24 24"
        fill="none"
        stroke={ink}
        strokeWidth={2.15}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <Circle cx={12} cy={12} r={9.3} />
        <Path d={icon} />
      </Svg>
      <Text style={[s.text, { color: ink }]}>{tr(label)}</Text>
    </View>
  );
}
const s = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    maxWidth: '100%',
    gap: 6,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 11,
    borderRadius: 18,
  },
  text: { fontFamily: 'AfacadFlux_700Bold', fontSize: 16, lineHeight: 21, flexShrink: 1 },
});
