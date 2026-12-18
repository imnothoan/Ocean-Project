import { ApplicantActions, ApplicantDetail } from '../VolunteerLists';
import { Frame } from '../components';
import { useLiveData } from '../live';

// Figma 614:766 · Q - 35
export function Q35Screen() {
  const { c, data } = useLiveData();
  const pending = data.applications.some((a) => a.user_id === c.values.applicantId && a.status === 'pending');
  return (
    <Frame
      toolbar={{ title: 'Volunteer Application', backId: '614:768' }}
      id="614:766"
      width={393.0}
      height={852}
      background={"#ffffff"}
      bottomControls={pending ? <ApplicantActions /> : undefined}
    >
      <ApplicantDetail/>
    </Frame>
  );
}
