import { MapLegend } from '../FilterPanels';
import { useLiveData } from '../live';

export function Q7Screen() {
  const { c } = useLiveData();
  return <MapLegend onClose={c.back} />;
}
