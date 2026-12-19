import { StyleSheet } from 'react-native';

// Form styles of the admin announcement screen, modelled on Figma "Q - 39" (1335:4347,
// Volunteer Application), the frame VolunteerForm.tsx is built from. VolunteerForm keeps its
// styles private, so the values are copied here; that file is not changed.
//
// Same as VolunteerForm.tsx (copied): form padding/gap, field gap, notesFooter, keyAction,
// keyText, multiline, segment padding, submit, buttonText.
// Taken from Figma where it differs from VolunteerForm.tsx:
//   form       bottom corners rounded 24
//   label      lineHeight 22.8, colour #2b2b2bdb (code: 23, #353535)
//   inputBox   border 0.5 #2b2b2b33, height 48 (code: 1 #d7dce0, 50)
//   input      19 / #2b2b2bb3, left inset 13 (code: 18 / #2b2b2b, 14)
//   placeholder #2b2b2b82 (code: #73787d)
//   focused    1px #43c4d6 border with a 4px #ddf3f6 ring inside the field (code: 3px ring outside)
//   notes      height 121
//   counter    size 16 (code: 14)
//   segments   #e2e8f070 with 0.4 #2b2b2b33 border, radius 10, height 48; selected radius 12,
//              text 18 #2b2b2bb3 Regular (code: #edf2f6, no border, 12; 10; 16 #49535c)
//   terms      colour #2b2b2bdb (code: #363b40)
// Kept from VolunteerForm.tsx for contrast, as Q chose: counter colour #576973 (Figma #2b2b2b69),
// selected segment text #017a92 (Figma #43c4d6), button text #093944 (Figma white).
// terms keeps lineHeight 20: Figma's 16 clips Vietnamese diacritics.

export const placeholderColor = '#2b2b2b82';

export const formStyles = StyleSheet.create({
  form: {
    paddingHorizontal: 12,
    paddingTop: 16,
    paddingBottom: 28,
    backgroundColor: '#f8fafc',
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    gap: 16,
  },
  field: { gap: 6 },
  label: { fontFamily: 'AfacadFlux_700Bold', fontSize: 18, lineHeight: 22.8, color: '#2b2b2bdb' },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 10,
    minHeight: 48,
    borderWidth: 0.5,
    borderColor: '#2b2b2b33',
  },
  focused: { borderWidth: 1, borderColor: '#43c4d6', boxShadow: 'inset 0 0 0 4px #ddf3f6' },
  input: {
    flex: 1,
    minWidth: 0,
    minHeight: 46,
    paddingHorizontal: 13,
    paddingVertical: 10,
    fontFamily: 'AfacadFlux_400Regular',
    fontSize: 19,
    color: '#2b2b2bb3',
  },
  notes: { flexDirection: 'column', alignItems: 'stretch', paddingBottom: 6, minHeight: 121 },
  multiline: { flex: 0, minHeight: 88, textAlignVertical: 'top' },
  notesFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 6 },
  counter: {
    textAlign: 'right',
    paddingHorizontal: 14,
    color: '#576973',
    fontSize: 16,
    fontFamily: 'AfacadFlux_400Regular',
  },
  keyAction: {
    minWidth: 44,
    minHeight: 44,
    paddingHorizontal: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  keyText: { color: '#09667c', fontSize: 15, fontFamily: 'AfacadFlux_600SemiBold' },
  segments: {
    flexDirection: 'row',
    minHeight: 48,
    padding: 3,
    borderRadius: 10,
    borderWidth: 0.4,
    borderColor: '#2b2b2b33',
    backgroundColor: '#e2e8f070',
  },
  segment: { flex: 1, minHeight: 42, padding: 4, alignItems: 'center', justifyContent: 'center' },
  selectedSegment: { backgroundColor: '#fff', borderRadius: 12 },
  segmentText: {
    fontFamily: 'AfacadFlux_400Regular',
    fontSize: 18,
    textAlign: 'center',
    color: '#2b2b2bb3',
  },
  selectedText: { color: '#017a92' },
  terms: {
    flex: 1,
    fontFamily: 'AfacadFlux_400Regular',
    fontSize: 16,
    lineHeight: 20,
    color: '#2b2b2bdb',
  },
  submit: {
    backgroundColor: '#43c4d6',
    borderRadius: 24,
    minHeight: 60,
    justifyContent: 'center',
    padding: 12,
  },
  buttonText: {
    textAlign: 'center',
    color: '#093944',
    fontSize: 20,
    fontFamily: 'AfacadFlux_700Bold',
  },
});
