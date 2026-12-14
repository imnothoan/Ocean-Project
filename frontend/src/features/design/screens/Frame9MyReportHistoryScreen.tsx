import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLiveData } from "../live";
import {
  ReportFilters,
  ReportHistory,
  ReportHistoryActions,
} from "../ReportLists";
import { Frame } from "../components";

export function Frame9MyReportHistoryScreen() {
  const { c } = useLiveData();
  const insets = useSafeAreaInsets();

  return (
    <Frame
      id="230:1379"
      width={393}
      height={852}
      background="#fff"
      toolbar={{ title: "My reports", backId: "892:2809" }}
      header={<ReportFilters />}
      scrollResetKey={c.values.historyFilter}
      bottomControls={
        <View style={{ paddingTop: 8, marginBottom: -insets.bottom }}>
          <ReportHistoryActions />
        </View>
      }
    >
      <ReportHistory />
    </Frame>
  );
}
