import { ReportTimeline } from '../ReportLists';
import { Frame } from '../components';

// Figma 1249:216 · 16. Report Status Tracker
export function Frame16ReportStatusTrackerScreen() {
  return (
    <Frame toolbar={{ title: 'Report Status', backId: '1249:290' }} id="1249:216" width={393} height={852} background="#fff">
      <ReportTimeline />
    </Frame>
  );
}
