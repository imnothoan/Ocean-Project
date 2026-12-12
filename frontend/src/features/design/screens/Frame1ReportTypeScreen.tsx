import { Image } from 'expo-image';
import { Pressable, Text, View } from 'react-native';
import { tr } from '../../../i18n/messages';
import { BrandHeader } from '../ScreenHeader';
import { PhoneTabPage } from '../components';
import { useLiveData } from '../live';
import { k, Mark } from '../CommunityKit';
import { colors } from '../../../theme/tokens';

const categories = [
  [
    '230:2160',
    'Pollution & waste',
    'Litter, old nets or an oil spill',
    require('../../../../assets/community/marine-debris.jpg'),
  ],
  [
    '230:2205',
    'Marine wildlife',
    'A sighting or an animal in distress',
    require('../../../../assets/community/green-turtle.jpg'),
  ],
] as const;

// High Fidelity 2.0 · 7847:496
export function Frame1ReportTypeScreen() {
  const { c } = useLiveData();
  return (
    <PhoneTabPage id="230:1093" header={<BrandHeader />}>
      <View style={{ gap: 6, paddingTop: 4, paddingBottom: 6 }}>
        <Text accessibilityRole="header" style={[k.strong, { fontSize: 29, lineHeight: 34 }]}>
          {tr('What did you see?')}
        </Text>
        <Text style={[k.text, { color: colors.ink }]}>
          {tr('Choose what fits best. Keep a safe distance when taking photos.')}
        </Text>
      </View>
      {categories.map(([id, title, detail, image]) => (
        <Pressable
          key={id}
          testID={id}
          accessibilityRole="button"
          onPress={c.binding.actions[id]}
          style={({ pressed }) => [{ gap: 10, paddingBottom: 8, borderRadius: 14 }, pressed && k.press]}
        >
          <Image
            accessible={false}
            source={image}
            contentFit="cover"
            style={{ width: '100%', aspectRatio: 2.86, borderRadius: 14 }}
          />
          <View style={k.row}>
            <View style={[k.grow, { gap: 3 }]}>
              <Text style={[k.strong, { fontSize: 21, lineHeight: 26 }]}>{tr(title)}</Text>
              <Text style={[k.meta, { fontSize: 16, lineHeight: 21 }]}>{tr(detail)}</Text>
            </View>
            <Mark name="arrow" color={colors.primary} />
          </View>
        </Pressable>
      ))}
      <Pressable
        accessibilityRole="button"
        testID="1639:3189"
        onPress={() => c.go('230:1379')}
        style={k.action}
      >
        <Text style={k.link}>{tr('View my reports')}</Text>
      </Pressable>
    </PhoneTabPage>
  );
}
