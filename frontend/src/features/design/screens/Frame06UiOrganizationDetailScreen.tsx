import { GroupDetail } from '../CommunityContent';
import { PhoneTabPage } from '../components';
import { ScreenHeader } from '../ScreenHeader';

export function Frame06UiOrganizationDetailScreen() {
  return (
    <PhoneTabPage
      id="119:3037"
      scroll="list"
      header={<ScreenHeader title="Group details" backId="119:3040" />}
    >
      <GroupDetail />
    </PhoneTabPage>
  );
}
