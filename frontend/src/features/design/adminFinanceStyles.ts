import { Platform, StyleSheet, type ViewStyle } from 'react-native';
import { colors } from '../../theme/tokens';

// Fund & Transparency (292:4283). Same language as the admin user screens:
//   screen #f2f4f5 (adminUsersStyles screenBg), white cards radius 16 with the soft shadow and
//   aqua #43C4D6 group bar of AdminUserDetailScreen, teal #006F86 (colors.primary) for amounts.
// Type: group titles 17 Bold navy, totals 17 Bold teal, labels 13 ink, row titles 15 SemiBold.
// Spacing: margin 16, groups 22 apart, title → card 12, card padding 16.

const shadow = (Platform.select({
  web: { boxShadow: '0 2px 12px rgba(9, 23, 39, 0.06)' },
  android: { elevation: 2 },
  default: { shadowColor: '#091727', shadowOpacity: 0.06, shadowRadius: 12, shadowOffset: { width: 0, height: 2 } },
}) ?? {}) as ViewStyle;

export const aqua = '#43C4D6';

export const fs = StyleSheet.create({
  page: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 24, gap: 22 },
  group: { gap: 12 },
  groupHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  accent: { width: 4, height: 18, borderRadius: 2, backgroundColor: aqua },
  groupTitle: { flex: 1, fontFamily: 'AfacadFlux_700Bold', fontSize: 17, lineHeight: 22, color: colors.navy },
  card: { backgroundColor: '#fff', borderRadius: 16, padding: 16, gap: 12, ...shadow },

  // Header refresh: same 44 circle as the toolbar back button (ScreenHeader s.circle / s.surface).
  refresh: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: '#a5e0f2' },

  // Total line: three equal columns split by hairlines.
  totals: { flexDirection: 'row', gap: 0, paddingHorizontal: 8, paddingVertical: 14 },
  total: { flex: 1, minWidth: 0, paddingHorizontal: 8, gap: 2 },
  totalSplit: { borderLeftWidth: StyleSheet.hairlineWidth, borderLeftColor: '#DCE6EB' },
  totalValue: { fontFamily: 'AfacadFlux_700Bold', fontSize: 17, lineHeight: 22, color: colors.primary },

  state: { gap: 10, alignItems: 'stretch' },
  stateRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  retry: {
    alignSelf: 'flex-start',
    minHeight: 40,
    paddingHorizontal: 16,
    justifyContent: 'center',
    borderRadius: 20,
    backgroundColor: aqua,
  },
  retryText: { fontFamily: 'AfacadFlux_700Bold', fontSize: 15, lineHeight: 20, color: '#093944' },

  label: { fontFamily: 'AfacadFlux_400Regular', fontSize: 13, lineHeight: 18, color: colors.ink },
  line: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: '#DCE6EB' },

  row: { gap: 8, paddingVertical: 4 },
  rowHead: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 },
  rowText: { flex: 1, minWidth: 0, gap: 2 },
  rowTitle: { fontFamily: 'AfacadFlux_600SemiBold', fontSize: 15, lineHeight: 20, color: colors.navy },
  chevron: { width: 16, height: 16 },
  chevronOpen: { transform: [{ rotate: '90deg' }] },
  updates: { gap: 8, paddingLeft: 12, borderLeftWidth: 2, borderLeftColor: '#E3F6F9' },
  updateTitle: { fontFamily: 'AfacadFlux_600SemiBold', fontSize: 14, lineHeight: 19, color: colors.navy },

  track: { height: 8, borderRadius: 4, backgroundColor: '#E8EDF0', overflow: 'hidden' },
  fill: { height: 8, borderRadius: 4, backgroundColor: aqua },
  amount: { fontFamily: 'AfacadFlux_700Bold', fontSize: 15, lineHeight: 20, color: colors.primary },
});
