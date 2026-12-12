import { SearchHeader, SearchRow } from '../ScreenHeader';
import { tr } from '../../../i18n/messages';
import { CommunitySection, GroupDirectory } from '../CommunityContent';
import { Image } from 'expo-image';
import { Pressable, Text, View, StyleSheet } from 'react-native';
import { useCommunity } from '../CommunityContext';
import { Frame } from '../components';

// Figma 115:2686 · 05_UI_Groups_Organizations
export function Frame05UiGroupsOrganizationsScreen() {
  const { controller: c } = useCommunity();
  const selected = c.values.groupCategory || 'All';
  return (
    <Frame
      toolbar={{ title: 'Groups', backId: '115:2689' }}
      id="115:2686"
      width={393.0}
      height={852}
      background="#fff"
      header={
        <SearchHeader>
          <SearchRow
            id="115:2700"
            label={tr('Search groups or causes')}
            placeholder={tr('Search groups or causes')}
            value={c.values.groupSearch}
            change={(text) => c.setValue('groupSearch', text)}
          />
          <View
            accessibilityRole="radiogroup"
            accessibilityLabel={tr('Group category')}
            style={s.filters}
          >
            {['All', 'Cleanup', 'Wildlife', 'Education'].map((name, i) => (
              <Pressable
                key={name}
                testID={'115:' + (2706 + i * 2)}
                accessibilityRole="radio"
                accessibilityLabel={tr(name)}
                accessibilityState={{ checked: selected === name }}
                aria-checked={selected === name}
                onPress={() => c.setValue('groupCategory', name)}
                style={s.touch}
              >
                <View style={[s.pill, selected === name && s.on]}>
                  <Text style={[s.label, selected === name && s.onText]}>{tr(name)}</Text>
                </View>
              </Pressable>
            ))}
          </View>
        </SearchHeader>
      }
    >
      <CommunitySection top={121} padding={20}>
        <View style={s.banner}>
          <Image
            source={require('../../../../assets/figma/mobile/978c5.jpg')}
            accessible={false}
            contentFit="cover"
            style={StyleSheet.absoluteFill}
          />
          <View style={s.shade} />
          <Text style={s.kicker}>{tr('BETTER TOGETHER')}</Text>
          <Text style={s.headline}>{tr('Find your people.\nMake a real impact.')}</Text>
          <Text style={s.caption}>{tr('Local communities for a healthier coast')}</Text>
        </View>
        <GroupDirectory />
      </CommunitySection>
    </Frame>
  );
}

const s = StyleSheet.create({
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: 5 },
  touch: { flexGrow: 1, minHeight: 44, justifyContent: 'center' },
  pill: {
    borderRadius: 16,
    backgroundColor: '#edfbff',
    paddingVertical: 5,
    paddingHorizontal: 8,
    alignItems: 'center',
  },
  on: { backgroundColor: '#08758e' },
  label: { fontFamily: 'AfacadFlux_700Bold', fontSize: 15, color: '#345362' },
  onText: { color: '#fff' },
  banner: {
    minHeight: 112,
    padding: 14,
    justifyContent: 'center',
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#164e62',
  },
  shade: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(4,34,48,0.56)' },
  kicker: { fontFamily: 'AfacadFlux_700Bold', fontSize: 13, color: '#fff' },
  headline: { fontFamily: 'AfacadFlux_700Bold', fontSize: 22, lineHeight: 25, color: '#fff' },
  caption: { fontFamily: 'AfacadFlux_400Regular', fontSize: 15, color: '#fff' },
});
