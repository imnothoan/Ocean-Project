import { ApplicationFilters, ApplicationQueue } from '../VolunteerLists';
import { Frame } from '../components';
import { useLiveData } from '../live';

// Figma 605:523 · Q - 34
export function Q34Screen() {
  const { c } = useLiveData();
  return (
    <Frame
      toolbar={{ title: 'Applications', backId: '605:599', titleId: '605:602' }}
      header={<ApplicationFilters />}
      scrollResetKey={JSON.stringify([c.values.applicationSearch, c.values.applicationStatus])}
      id="605:523"
      width={393}
      height={852}
      background="#ffffff"
    >
      <ApplicationQueue />
    </Frame>
  );
}
