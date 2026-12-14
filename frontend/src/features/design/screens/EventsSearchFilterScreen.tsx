import { FilterPanel } from '../FilterPanels';
import { useLiveData } from '../live';

export function EventsSearchFilterScreen() {
  const { c } = useLiveData();
  return <FilterPanel events onClose={c.back} />;
}

export function OrganizerFilterScreen() {
  const { c } = useLiveData();
  return <FilterPanel organizer onClose={c.back} />;
}
