
import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { tr } from '../../../i18n/messages';
import { BrandHeader } from '../ScreenHeader';
import { PhoneTabPage } from '../components';
import { useLiveData } from '../live';

const categories = [
  [
    '230:2160',
    'Pollution & waste',
    'Report trash, spills, or\nhazardous pollution.',
    require('../../../../assets/figma/mobile/b0953.png'),
  ],
  [
    '230:2205',
    'Rare marine species',
    'Share wildlife sightings\nresponsibly.',
    require('../../../../assets/figma/mobile/51246.png'),
  ],
] as const;

const tips = [
  [
    'Three simple steps', 'Add photos, a location and details',
    '#EAF8FB', '#CFF3FA',
    require('../../../../assets/figma/mobile/93212.svg'),
  ],
  [
    'Report responsibly', 'Stay safe and protect personal details.',
    '#E8F8F3', '#D0F2E4',
    require('../../../../assets/figma/mobile/58ba4.svg'),
  ],
] as const;

export function Frame1ReportTypeScreen() {
  const { c } = useLiveData();

  return (
    <PhoneTabPage id="230:1093" header={<BrandHeader />}>
      <View style={s.content}>
        <Image
          source={require('../../../../assets/figma/mobile/26947.png')}
          accessible={false} contentFit="cover" style={s.banner}
        />
        <View style={s.categories}>
          {categories.map(([id, title, detail, icon]) => (
            <Pressable key={id} testID={id} accessibilityRole="button"
              onPress={c.binding.actions[id]}
              style={({ pressed }) => [s.card, pressed && s.pressed]}>
              <Image accessible={false} source={icon} style={s.image} contentFit="cover" />
              <View style={s.copy}>
                <Text style={s.title}>{tr(title)}</Text>
                <Text style={s.body}>{tr(detail).replace('\n', ' ')}</Text>
              </View>
              <Image accessible={false}
                source={require('../../../../assets/figma/mobile/23a5d.svg')}
                style={s.chevron}
              />
            </Pressable>
          ))}
        </View>
        <View style={s.tips}>
          {tips.map(([title, detail, bg, iconBg, icon]) => (
            <View key={title} style={[s.note, { backgroundColor: bg }]}>
              <View style={[s.iconBox, { backgroundColor: iconBg }]}>
                <Image accessible={false} source={icon} style={s.tipIcon} />
              </View>
              <View style={s.copy}>
                <Text style={s.noteTitle}>{tr(title)}</Text>
                <Text style={s.noteBody}>{tr(detail)}</Text>
              </View>
            </View>
          ))}
        </View>
        <Pressable accessibilityRole="button" testID="1639:3189"
          onPress={() => c.go('230:1379')} style={s.action}>
          <Text style={s.link}>{tr('View my reports')}</Text>
        </Pressable>
      </View>
    </PhoneTabPage>
  );
}

const s = StyleSheet.create({
  content: { marginHorizontal: -20, marginTop: -10 },
  banner: { width: '100%', aspectRatio: 393 / 156 },
  categories: { marginHorizontal: 24, marginTop: -19, gap: 13 },
  card: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    minHeight: 96, padding: 16, borderRadius: 15,
    backgroundColor: '#fff', borderWidth: 1, borderColor: '#D8E5EC',
    shadowColor: '#225770', shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.09, shadowRadius: 4.5, elevation: 2,
  },
  pressed: { backgroundColor: '#EBFAFC' },
  image: { width: 60, height: 60, borderRadius: 30 },
  chevron: { width: 18, height: 18 },
  copy: { flex: 1, minWidth: 0, gap: 3 },
  title: { fontSize: 17, lineHeight: 21, fontFamily: 'AfacadFlux_700Bold', color: '#091727' },
  body: { fontSize: 13, lineHeight: 16, fontFamily: 'AfacadFlux_400Regular', color: '#3F596B' },
  tips: { marginHorizontal: 24, marginTop: 20, gap: 27 },
  note: { flexDirection: 'row', alignItems: 'center', gap: 11, padding: 12, minHeight: 66, borderRadius: 14 },
  iconBox: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  tipIcon: { width: 20, height: 20 },
  noteTitle: { fontSize: 15, fontFamily: 'AfacadFlux_600SemiBold', color: '#091727' },
  noteBody: { fontSize: 12, lineHeight: 15, fontFamily: 'AfacadFlux_400Regular', color: '#3F596B' },
  action: {
    width: '71%', minHeight: 41, marginTop: 27, alignSelf: 'center',
    borderRadius: 15, alignItems: 'center', justifyContent: 'center',
    backgroundColor: '#43C4D6',
  },
  link: { fontSize: 16, fontFamily: 'AfacadFlux_700Bold', color: '#fff' },
});
