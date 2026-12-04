import { FilterPanel } from '../FilterPanels';
import { useLiveData } from '../live';

export function Q2Screen() {
  const { c } = useLiveData();
  return <FilterPanel onClose={c.back} />;
}
