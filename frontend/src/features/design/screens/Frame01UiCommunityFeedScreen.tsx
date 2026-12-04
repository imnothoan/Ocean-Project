import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { tr } from '../../../i18n/messages';
import { CommunityFeed } from '../CommunityContent';
import { useCommunity } from '../CommunityContext';
import { addPostPhoto } from '../community';
import { initials } from '../communityView';
import { PhoneTabPage } from '../components';

// Figma 101:2769 · 01_UI_Community_Feed
export function Frame01UiCommunityFeedScreen() {
  const { controller: c, profile } = useCommunity();
  const following = c.values.feedFilter === 'following';
  const name = profile.display_name || tr(c.user ? 'Community member' : 'Guest');
  function composeWithPhoto(camera: boolean) {
    c.go('115:422');
    if (c.user) addPostPhoto(c, camera);
  }
  return (
    <PhoneTabPage key={c.values.publishedPostId ?? 'feed'} id="101:2769">
      <View style={s.page}>
        <Pressable accessibilityRole="button" accessibilityLabel={tr('Search community')}
          testID="701:495" style={s.search} onPress={() => c.go('666:2965')}>
          <Image accessible={false} source={require('../../../../assets/figma/mobile/82886.svg')} style={s.icon} />
          <Text style={[s.hint, s.grow]}>{tr('Search posts, groups or people')}</Text>
          <Image accessible={false} source={require('../../../../assets/figma/mobile/cb7a4.svg')} style={s.icon} />
        </Pressable>
        <View style={s.hero}>
          <Image accessible={false} source={require('../../../../assets/figma/mobile/efaeb.jpg')}
            contentFit="cover" style={StyleSheet.absoluteFill} />
          <Image accessible={false} source={require('../../../../assets/figma/mobile/dcf63.svg')}
            contentFit="fill" style={StyleSheet.absoluteFill} />
          <View style={s.heroCopy}>
            <Text style={s.kicker}>{tr('LOCAL IMPACT')}</Text>
            <Text accessibilityRole="header" style={s.headline}>
              {tr('Small actions.')}{'\n'}{tr('Cleaner shores.')}
            </Text>
            <Text style={s.heroNote}>{tr('Together for cleaner shores')}</Text>
          </View>
        </View>
        <View style={s.filters}>
          {(['For you', 'Following'] as const).map((label, index) => {
            const selected = following === (label === 'Following');
            return (
              <Pressable key={label} accessibilityRole="button" accessibilityState={{ selected }} aria-pressed={selected}
                testID={index ? '101:2785' : '101:2783'} style={s.chip}
                onPress={() => c.setValue('feedFilter', index ? 'following' : 'all')}>
                <View pointerEvents="none" style={[s.chipPlate, selected && s.selected]} />
                <Text style={[s.chipText, selected && s.selectedText]}>{tr(label)}</Text>
              </Pressable>
            );
          })}
          <Pressable accessibilityRole="button" accessibilityLabel={tr('Browse groups')} testID="755:459"
            style={s.chip} onPress={() => c.go('115:2686')}>
            <View pointerEvents="none" style={s.chipPlate} />
            <Text style={s.chipText}>{tr('Group')}</Text>
          </Pressable>
        </View>
        <View style={s.compose}>
          <Pressable accessibilityRole="button" accessibilityLabel={tr('Create a post')} testID="101:2793"
            onPress={() => c.go('115:422')} style={s.composeText}>
            <View style={s.avatar}><Text style={s.initials}>{initials(name)}</Text></View>
            <Text style={[s.hint, s.grow]}>{tr('Share a small action...')}</Text>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel={tr('Add photos')} testID="101:2794"
            style={s.tool} onPress={() => composeWithPhoto(false)}>
            <Image accessible={false} source={require('../../../../assets/figma/mobile/36661.svg')} style={s.icon} />
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel={tr('Take photo')} testID="101:2798"
            style={s.tool} onPress={() => composeWithPhoto(true)}>
            <Image accessible={false} source={require('../../../../assets/figma/mobile/27d3c.svg')} style={s.icon} />
          </Pressable>
        </View>
        <CommunityFeed />
      </View>
    </PhoneTabPage>
  );
}

const s = StyleSheet.create({
  page: { gap: 12, marginHorizontal: -8 },
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 8,
    minHeight: 44, backgroundColor: '#f2f5f6', borderRadius: 14 },
  grow: { flex: 1, minWidth: 0 },
  hint: { fontFamily: 'AfacadFlux_400Regular', fontSize: 16, lineHeight: 21, color: '#415a69' },
  icon: { width: 21, height: 21 },
  hero: { minHeight: 146, justifyContent: 'flex-end', overflow: 'hidden', borderRadius: 18, backgroundColor: '#24495a' },
  heroCopy: { paddingHorizontal: 15, paddingVertical: 12, gap: 5, backgroundColor: 'rgba(12,35,46,0.33)' },
  kicker: { alignSelf: 'flex-start', color: '#075b72', backgroundColor: '#effaff', borderRadius: 10,
    overflow: 'hidden', paddingHorizontal: 9, paddingVertical: 1, fontSize: 13, lineHeight: 18, fontFamily: 'AfacadFlux_700Bold' },
  headline: { color: '#fff', fontFamily: 'AfacadFlux_700Bold', fontSize: 24, lineHeight: 28 },
  heroNote: { color: '#fff', fontFamily: 'AfacadFlux_600SemiBold', fontSize: 15, lineHeight: 20 },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { minHeight: 44, flexBasis: 'auto', flexGrow: 1, paddingHorizontal: 10, paddingVertical: 7,
    alignItems: 'center', justifyContent: 'center' },
  chipPlate: { ...StyleSheet.absoluteFill, borderRadius: 22, backgroundColor: '#eff3f5' },
  chipText: { textAlign: 'center', color: '#344e5d', fontFamily: 'AfacadFlux_700Bold', fontSize: 16, lineHeight: 21 },
  selected: { backgroundColor: '#086e88' },
  selectedText: { color: '#fff' },
  compose: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 7, paddingVertical: 4,
    borderWidth: 1, borderColor: '#bdcdd5', borderRadius: 15 },
  composeText: { flex: 1, flexDirection: 'row', gap: 8, minHeight: 44, alignItems: 'center' },
  avatar: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#e0eaed', alignItems: 'center', justifyContent: 'center' },
  initials: { color: '#274d5f', fontSize: 13, fontFamily: 'AfacadFlux_700Bold' },
  tool: { width: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
});
