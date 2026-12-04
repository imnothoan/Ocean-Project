import { Image } from 'expo-image';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { tr } from '../../../i18n/messages';
import { PublicProfile } from '../CommunityContent';
import { useCommunity } from '../CommunityContext';

// Figma 666:4125 · 08_UI_Public_Profile
export function Frame08UiPublicProfileScreen() {
  const { controller } = useCommunity();
  const insets = useSafeAreaInsets();
  return (
    <View testID="frame-666:4125" style={[s.page, { paddingTop: insets.top }]}>
      <View style={s.column}>
        <View style={s.header}>
          <Pressable accessibilityRole="button" accessibilityLabel={tr('Back')}
            testID="666:4128" onPress={() => controller.go('back')} style={s.back}>
            <Image accessible={false} source={require('../../../../assets/figma/mobile/70f9a.svg')} style={s.backIcon} />
          </Pressable>
          <View style={s.titlePlate}>
            <Text accessibilityRole="header" testID="666:4134" style={s.title}>{tr('Profile')}</Text>
          </View>
          <View style={s.spacer} />
        </View>
        <ScrollView contentInsetAdjustmentBehavior="never" keyboardShouldPersistTaps="handled"
          contentContainerStyle={[s.content, { paddingBottom: insets.bottom + 16 }]}
          scrollIndicatorInsets={{ bottom: insets.bottom }}>
          <PublicProfile />
        </ScrollView>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#fff' },
  column: { flex: 1, width: '100%', maxWidth: 600, alignSelf: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8,
    paddingHorizontal: 20, paddingTop: 8, paddingBottom: 10 },
  back: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  backIcon: { width: 43, height: 43 },
  spacer: { width: 44 },
  titlePlate: { flexShrink: 1, minHeight: 44, minWidth: 142, borderRadius: 22, paddingHorizontal: 20,
    paddingVertical: 5, alignItems: 'center', justifyContent: 'center', backgroundColor: '#a5e0f2' },
  title: { fontFamily: 'AfacadFlux_700Bold', color: '#3f596b', textAlign: 'center', fontSize: 20 },
  content: { paddingTop: 15, paddingHorizontal: 20, gap: 8 },
});
