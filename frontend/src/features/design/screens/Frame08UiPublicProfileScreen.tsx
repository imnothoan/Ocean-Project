import { ScreenHeader } from '../ScreenHeader';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { tr } from '../../../i18n/messages';
import { PublicProfile } from '../CommunityContent';

// Figma 666:4125 · 08_UI_Public_Profile
export function Frame08UiPublicProfileScreen() {
  const insets = useSafeAreaInsets();
  return (
    <View testID="frame-666:4125" style={[s.page, { paddingTop: insets.top }]}>
      <View style={s.column}>
        <ScreenHeader title={tr('Profile')} titleId="666:4134" backId="666:4128" />
        <ScrollView
          contentInsetAdjustmentBehavior="never"
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[s.content, { paddingBottom: insets.bottom + 16 }]}
          scrollIndicatorInsets={{ bottom: insets.bottom }}
        >
          <PublicProfile />
        </ScrollView>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#fff' },
  column: { flex: 1, width: '100%', maxWidth: 600, alignSelf: 'center' },
  content: { paddingTop: 15, paddingHorizontal: 20, gap: 8 },
});
