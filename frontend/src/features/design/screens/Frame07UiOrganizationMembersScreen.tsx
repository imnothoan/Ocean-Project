import { useContext } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { tr } from '../../../i18n/messages';
import { CommunitySection, GroupMembers } from '../CommunityContent';
import { Frame, Interaction } from '../components';
import { SearchHeader, SearchRow } from '../ScreenHeader';

// Figma 666:3366 · 07_UI_Organization_Members
export function Frame07UiOrganizationMembersScreen() {
  const { labels, fields, actions } = useContext(Interaction);
  const search = fields?.['666:3387'];
  return (
    <Frame
      toolbar={{ title: 'Members', backId: '666:3369' }}
      id="666:3366"
      width={393}
      height={852}
      background="#fff"
      header={
        search && (
          <SearchHeader>
            <SearchRow
              id="666:3387"
              label={tr('Search members')}
              placeholder={tr('Search members')}
              value={search.value}
              change={search.update}
            />
          </SearchHeader>
        )
      }
    >
      <CommunitySection top={128} padding={20}>
        <View style={s.group}>
          <View style={{ flex: 1 }}>
            <Text style={s.name}>{labels?.['666:3380']}</Text>
            <Text style={s.subtitle}>{labels?.['666:3381']}</Text>
          </View>
          <Pressable
            testID="666:3383"
            accessibilityRole="button"
            style={s.action}
            onPress={actions?.['666:3383']}
          >
            <Text style={s.link}>{tr('Invite')}</Text>
          </Pressable>
        </View>
        <GroupMembers />
      </CommunitySection>
    </Frame>
  );
}

const s = StyleSheet.create({
  group: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 16,
    padding: 14,
    backgroundColor: '#eaf7fb',
  },
  name: { fontFamily: 'AfacadFlux_700Bold', color: '#153b4b', fontSize: 19, lineHeight: 23 },
  subtitle: { fontFamily: 'AfacadFlux_400Regular', color: '#3f5f70', fontSize: 16, lineHeight: 21 },
  action: {
    minHeight: 44,
    borderRadius: 15,
    backgroundColor: '#056c84',
    justifyContent: 'center',
    paddingHorizontal: 15,
  },
  link: { fontFamily: 'AfacadFlux_700Bold', color: '#fff', fontSize: 16 },
});
