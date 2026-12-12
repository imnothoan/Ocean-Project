import { AdminReportMetrics } from '../Impact';
import { Frame } from '../components';

// Figma 292:4198 · Q - 14
export function Q14Screen() {
  return (
    <Frame toolbar={{ title: 'Analytics & Reports', backId: '292:4202' }} id="292:4198" width={393.0} height={993} background={"#ffffff"}>
      <AdminReportMetrics />
    </Frame>
  );
}
