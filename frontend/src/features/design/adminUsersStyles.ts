import { StyleSheet } from 'react-native';

// Styles shared by the admin user screens (list and detail). Sources:
//   screen     #f2f4f5 (Q-37 722:7102)
//   avatar     44 round; Admin and CTV teal #e3f6f9 (Q-37 Overview tile 727:418) with
//              #006F86 (colors.primary), Member grey #e8edf0 (Users tile 727:466) with #000.
//              Green is kept for statuses only (Q).
//   title      AfacadFlux_700Bold 17 / 22.8, #000 (Q-37 row titles)
//   secondary  13 / 18 #3F596B (colors.ink, 7.4:1 on white)
//   chevron    16×16 (Q37Screen.tsx `chevron`)
//   pills      24 high, 12 / 16 SemiBold, padding 10 (Q, same on the list and the detail screen).
//              Role pills use the avatar colours; locked accounts add u.locked / lockedText
//              (q34Badge rejected) with a 14 lock from adminUsersIcons.tsx.
//   search     ScreenHeader.tsx Magnifier (22×22, #234d62, stroke 2) on a white radius-16 field.
//   chips      ReportLists.tsx mod.chip / chipText (Report Moderation), min height 36 (Q);
//              selected #006F86 (colors.primary) with white text.
//   outcome    AdminAnnouncementScreen.tsx s.outcome / success / failure.
// Card layout and spacing live in each screen.

export const screenBg = '#f2f4f5';

export const u = StyleSheet.create({
  pressed: { opacity: 0.75 },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileAdmin: { backgroundColor: '#e3f6f9' },
  tileCtv: { backgroundColor: '#e3f6f9' },
  tileMember: { backgroundColor: '#e8edf0' },
  initial: { fontFamily: 'AfacadFlux_700Bold', fontSize: 17, lineHeight: 22.8 },
  initialAdmin: { color: '#006F86' },
  initialCtv: { color: '#006F86' },
  initialMember: { color: '#000' },
  text: { flex: 1, minWidth: 0 },
  nameLine: { flexDirection: 'row', alignItems: 'center', gap: 8, minWidth: 0 },
  name: { flexShrink: 1 },
  badge: { flexShrink: 0 },
  lockedPill: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  title: { fontFamily: 'AfacadFlux_700Bold', fontSize: 17, lineHeight: 22.8, color: '#000' },
  meta: { fontFamily: 'AfacadFlux_400Regular', fontSize: 13, lineHeight: 18, color: '#3F596B' },
  chevron: { width: 16, height: 16 },

  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingLeft: 14,
    minHeight: 48,
    borderRadius: 16,
    backgroundColor: '#fff',
  },

  chipRow: { flexDirection: 'row', gap: 8 },
  chip: {
    minHeight: 36,
    paddingHorizontal: 14,
    justifyContent: 'center',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#DCE6EB',
    backgroundColor: '#fff',
  },
  chipOn: { borderColor: 'transparent', backgroundColor: '#006F86' },
  chipText: { fontSize: 13, lineHeight: 18, color: '#3B5563', fontFamily: 'AfacadFlux_400Regular' },
  chipTextOn: { color: '#fff', fontFamily: 'AfacadFlux_600SemiBold' },

  pill: { alignSelf: 'flex-start', height: 24, justifyContent: 'center', paddingHorizontal: 10, borderRadius: 12 },
  pillText: { fontFamily: 'AfacadFlux_600SemiBold', fontSize: 12, lineHeight: 16 },
  locked: { backgroundColor: '#FFE9ED' },
  lockedText: { color: '#992D43' },

  outcome: { padding: 12, borderRadius: 12, fontSize: 15, lineHeight: 20, fontFamily: 'AfacadFlux_600SemiBold' },
  success: { backgroundColor: '#e4f5f1', color: '#1f6b55' },
  failure: { backgroundColor: '#fbeae8', color: '#a74a45' },
  disabled: { opacity: 0.45 },
});

export const tones = {
  admin: { tile: u.tileAdmin, initial: u.initialAdmin, pill: true },
  ctv: { tile: u.tileCtv, initial: u.initialCtv, pill: true },
  member: { tile: u.tileMember, initial: u.initialMember, pill: false },
} as const;
