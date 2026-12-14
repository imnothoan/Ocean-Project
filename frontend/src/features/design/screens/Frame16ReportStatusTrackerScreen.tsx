import { ReportTimeline, ReportTrackerActions } from "../ReportLists";

import { Frame } from "../components";

export function Frame16ReportStatusTrackerScreen() {
  return (
    <Frame
      toolbar={{
        title: "Report Status",
        backId: "1249:290",
      }}
      id="1249:216"
      width={393}
      height={852}
      background="#fff"
      bottomControls={<ReportTrackerActions />}
    >
      <ReportTimeline />
    </Frame>
  );
}
