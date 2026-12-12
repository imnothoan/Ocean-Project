import { ReportFilters, ReportHistory } from '../ReportLists';
import { Frame } from '../components';
import { useLiveData } from '../live';

// Figma 292:4022 · Q - 10
export function Q10Screen() {
  const { c } = useLiveData();
  return (
    <Frame
      toolbar={{ title: 'Report Moderation', backId: '292:4035' }}
      header={<ReportFilters moderation />}
      scrollResetKey={JSON.stringify([c.values.modSearch, c.values.modSeverity])}
      id="292:4022"
      width={393}
      height={852}
      background="#fff"
    >
      <ReportHistory moderation />
    </Frame>
  );
}
