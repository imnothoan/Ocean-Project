import { useLiveData } from '../live';
import { ReportFilters, ReportHistory } from '../ReportLists';
import { Frame } from '../components';

// Figma 230:1379 · 9. My Report History
export function Frame9MyReportHistoryScreen() {
  const { c } = useLiveData();
  return (
    <Frame
      toolbar={{ title: 'My reports', backId: '892:2809' }}
      header={<ReportFilters />}
      scrollResetKey={c.values.historyFilter}
      id="230:1379"
      width={393}
      height={852}
      background="#fff"
    >
      <ReportHistory />
    </Frame>
  );
}
