import { Trends } from '../ImpactCharts';
import { Frame } from '../components';

// Figma 311:716 · Frame 4 - Time Trends Analytics
export function Frame4TimeTrendsAnalyticsScreen() {
  return (
    <Frame toolbar={{ title: 'Pollution Trends', backId: '311:747' }} id="311:716" width={393.0} height={852} background={"#ffffff"}>
      <Trends/>
    </Frame>
  );
}
