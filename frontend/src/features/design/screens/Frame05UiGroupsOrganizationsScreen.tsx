import { BrandHeader } from '../ScreenHeader';
import { CommunitySearch, FeedControls } from '../FeedControls';
import { GroupDirectory } from '../CommunityContent';
import { PhoneTabPage } from '../components';

// High Fidelity 2.0 · 7839:142
export function Frame05UiGroupsOrganizationsScreen() {
  return (
    <PhoneTabPage
      id="115:2686"
      header={
        <BrandHeader>
          <CommunitySearch groups />
        </BrandHeader>
      }
    >
      <FeedControls groups />
      <GroupDirectory />
    </PhoneTabPage>
  );
}
