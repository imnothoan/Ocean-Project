import { ReportHistory } from '../ReportLists';
import { Frame } from '../components';

// Figma 230:1379 · 9. My Report History
export function Frame9MyReportHistoryScreen() {
  return (
    <Frame toolbar={{ title: 'My reports', backId: '892:2809' }} id="230:1379" width={393} height={852} background="#fff">
      <ReportHistory />
    </Frame>
  );
}
