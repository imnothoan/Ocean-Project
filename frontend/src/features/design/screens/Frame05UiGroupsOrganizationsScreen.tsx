import { BrandHeader } from '../ScreenHeader';
import { FeedControls } from '../FeedControls';
import { CommunitySection, GroupDirectory } from '../CommunityContent';
import { Frame } from '../components';

// High Fidelity 2.0 · 7839:142
export function Frame05UiGroupsOrganizationsScreen() {
  return (
    <Frame id="115:2686" width={393} height={852} background="#fff" header={<BrandHeader />}>
      <CommunitySection top={69} padding={20}>
        <FeedControls groups />
        <GroupDirectory />
      </CommunitySection>
    </Frame>
  );
}
