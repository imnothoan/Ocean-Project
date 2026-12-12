import { AreaDetail } from '../AreaDashboard';
import { Frame } from '../components';

// Figma 311:869 · Frame 6 - Area Comparison
export function Frame6AreaComparisonScreen() {
  return (
    <Frame toolbar={{ title: 'Area Comparison', backId: '311:918' }} id="311:869" width={393.0} height={852} background={"#ffffff"}>
      <AreaDetail compare/>
    </Frame>
  );
}
