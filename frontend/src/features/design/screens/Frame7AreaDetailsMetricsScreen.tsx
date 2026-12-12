import { AreaDetail } from '../AreaDashboard';
import { Frame } from '../components';

// Figma 311:942 · Frame 7 - Area Details Metrics
export function Frame7AreaDetailsMetricsScreen() {
  return (
    <Frame toolbar={{ title: 'Area Details', backId: '311:1069' }} id="311:942" width={393.0} height={852} background={"#ffffff"}>
      <AreaDetail/>
    </Frame>
  );
}
