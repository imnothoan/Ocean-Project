import { ApplicantDetail } from '../VolunteerLists';
import { Frame } from '../components';

// Figma 614:766 · Q - 35
export function Q35Screen() {
  return (
    <Frame toolbar={{ title: 'Volunteer Application', backId: '614:768' }} id="614:766" width={393.0} height={1523} background={"#ffffff"}>
      <ApplicantDetail/>
    </Frame>
  );
}
