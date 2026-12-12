import { RegistrationReview } from '../EventLists';
import { Frame } from '../components';

// Figma 1356:347 · Approve Participants
export function ApproveParticipantsScreen() {
  return (
    <Frame toolbar={{ title: 'Approve Participants', backId: '1356:381', shortcut: { id: '1356:384', kind: 'people' } }} id="1356:347" width={393.0} height={1099} background={"#ffffff"}>
      <RegistrationReview/>
    </Frame>
  );
}
