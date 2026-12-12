import { CommunitySection, GroupDetail } from '../CommunityContent';
import { Frame } from '../components';

export function Frame06UiOrganizationDetailScreen() {
  return (
    <Frame
      toolbar={{ title: 'Group details', backId: '119:3040' }}
      id="119:3037"
      width={393}
      height={852}
      background="#fff"
    >
      <CommunitySection top={120} padding={20}>
        <GroupDetail />
      </CommunitySection>
    </Frame>
  );
}
