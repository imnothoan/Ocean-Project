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

// Figma 230:1093 · Keep the illustrations, let the translated copy set the card height.
export function Frame1ReportTypeScreen() {
  const { c } = useLiveData();
  return (
    <PhoneTabPage id="230:1093" header={<BrandHeader />}>
      <Image
        source={require('../../../../assets/figma/mobile/26947.png')}
        accessible={false}
        contentFit="cover"
        style={s.banner}
      />
      {categories.map(([id, title, detail, icon]) => (
        <Pressable
          key={id}
          testID={id}
          accessibilityRole="button"
          onPress={c.binding.actions[id]}
          style={({ pressed }) => [s.row, s.card, pressed && s.pressed]}
        >
          <Image accessible={false} source={icon} style={s.image} contentFit="contain" />
          <View style={s.copy}>
            <Text style={s.title}>{tr(title)}</Text>
            <Text style={s.body}>{tr(detail).replace('\n', ' ')}</Text>
          </View>
          <Image
            accessible={false}
            source={require('../../../../assets/figma/mobile/23a5d.svg')}
            style={s.chevron}
          />
        </Pressable>
      ))}
      <Pressable
        accessibilityRole="button"
        testID="1639:3189"
        onPress={() => c.go('230:1379')}
        style={s.action}
      >
        <Text style={s.link}>{tr('View my reports')}</Text>
      </Pressable>
      <View style={s.note}>
        <Text style={s.title}>{tr('Report responsibly')}</Text>
        <Text style={s.body}>
          {tr('Add photos, a location and details')}. {tr('Stay safe and protect personal details.')}
        </Text>
      </View>
    </PhoneTabPage>
  );
}
const s = StyleSheet.create({
  banner: { width: '100%', aspectRatio: 2.75, borderRadius: 18, backgroundColor: '#e0f6fa' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  card: {
    padding: 14,
    borderRadius: 18,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#cbdee6',
  },
  pressed: { backgroundColor: '#ebfafc' },
  image: { width: 55, height: 55 },
  chevron: { width: 17, height: 17 },
  copy: { flex: 1, gap: 4 },
  title: { fontSize: 19, lineHeight: 23, fontFamily: 'AfacadFlux_700Bold', color: '#123749' },
  body: { fontSize: 16, lineHeight: 21, fontFamily: 'AfacadFlux_400Regular', color: '#415c6b' },
  action: {
    minHeight: 48,
    padding: 10,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#046f88',
  },
  link: { fontSize: 18, fontFamily: 'AfacadFlux_700Bold', color: '#fff', textAlign: 'center' },
  note: { padding: 16, borderRadius: 16, gap: 5, backgroundColor: '#eaf8fb' },
});
