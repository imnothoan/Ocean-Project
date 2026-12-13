import { useContext } from 'react';
import { Cover } from '../CitizenKit';
import { useCommunity } from '../CommunityContext';
import { k } from '../CommunityKit';
import { Pressable, Text } from 'react-native';
import { tr } from '../../../i18n/messages';
import { CommunitySection, GroupMembers, groupImage } from '../CommunityContent';
import { Frame, Interaction } from '../components';
import { SearchRow } from '../ScreenHeader';

// Figma 666:3366 · 07_UI_Organization_Members
export function Frame07UiOrganizationMembersScreen() {
  const { labels, fields, actions } = useContext(Interaction);
  const { controller: c, groups, inviteCopied } = useCommunity();
  const group = groups.find((g) => g.id === c.values.groupId);
  const search = fields?.['666:3387'];
  return (
    <Frame
      toolbar={{ title: 'Members', backId: '666:3369' }}
      id="666:3366"
      width={393}
      height={852}
      background="#fff"
    >
      <CommunitySection top={128} padding={20}>
        <Cover
          source={groupImage(group?.image_key)}
          title={labels?.['666:3380'] || tr('Community')}
          subtitle={labels?.['666:3381']}
        />
        {search && (
          <SearchRow
            id="666:3387"
            label={tr('Search members')}
            placeholder={tr('Search members')}
            value={search.value}
            change={search.update}
          />
        )}
        <GroupMembers />
        <Pressable
          testID="666:3383"
          accessibilityRole="button"
          style={k.action}
          onPress={actions?.['666:3383']}
        >
          <Text style={k.link}>{tr(inviteCopied ? 'Invitation copied' : 'Invite')}</Text>
        </Pressable>
      </CommunitySection>
    </Frame>
  );
}
