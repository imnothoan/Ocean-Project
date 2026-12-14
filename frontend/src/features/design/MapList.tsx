import { statusLabel } from "./ReportStatus";
import { tr } from "../../i18n/messages";
import { Text, View } from "react-native";
import { Image } from "expo-image";
import { FlowSection, ListRow, SmallButton, styles, useLiveData } from "./live";
import { periodLabel, visibleMapItems, type MapItem } from "./mapResults";
import { ReportEvidence } from "./ReportEvidence";
import { currentMapLocation } from "./FilterPanels";
import { storage } from "../../lib/storage";

export function MapList() {
  const { c, data, loading } = useLiveData(),
    v = c.values;
  const all = visibleMapItems(data, v);
  const rows = all.filter((r) => !v.listStatus || r.status === v.listStatus);
  function open(row: MapItem, directions = false) {
    c.setValue(row.kind === "event" ? "eventId" : "reportId", row.id);
    c.setValue("mapKind", row.kind);
    c.setValue("evidenceIndex", "0");
    c.go(
      directions ? "403:3026" : row.kind === "event" ? "258:735" : "562:828",
    );
  }
  return (
    <FlowSection top={128}>
      <View style={styles.actions}>
        <SmallButton
          label={tr("By date")}
          selected={v.mapSort !== "distance"}
          onPress={() => c.setValue("mapSort", "")}
        />
        <SmallButton
          label={tr("Nearest to me")}
          selected={v.mapSort === "distance"}
          onPress={() =>
            c.run(async () => {
              const location = await currentMapLocation();
              c.setValue("mapOrigin", location);
              c.setValue("mapSort", "distance");
            })
          }
        />
      </View>
      <View style={styles.actions}>
        {[
          ["", "All"],
          ["submitted", "Reported"],
          ["planned", "Events"],
          ["published observation", "Research"],
          ["resolved", "Cleaned up"],
        ].map(([key, title]) => (
          <SmallButton
            key={title}
            label={
              tr(title) +
              " (" +
              (key ? all.filter((r) => r.status === key).length : all.length) +
              ")"
            }
            selected={(v.listStatus || "") === key}
            onPress={() => c.setValue("listStatus", key)}
          />
        ))}
      </View>
      {rows.map((r) => (
        <ListRow
          key={r.kind + r.id}
          title={
            r.kind === "report"
              ? r.pinType === "animal"
                ? tr("Rare marine species")
                : r.pinType === "pollution"
                  ? tr("Pollution & waste")
                  : tr(r.title)
              : tr(r.title)
          }
          description={[
            r.kind === "report" && r.pinType === "animal" && !r.approximate
              ? tr(r.title)
              : tr(r.category),
            r.location,
            periodLabel(r.date),
            r.distance == null
              ? ""
              : (r.approximate ? "≈ " : "") + r.distance.toFixed(1) + " km",
            statusLabel(r.status),
          ]
            .filter(Boolean)
            .join(" · ")}
        >
          {!!r.photo && (
            <View style={{ height: 90, borderRadius: 8, overflow: "hidden" }}>
              {r.kind === "report" ? (
                <ReportEvidence path={r.photo} />
              ) : (
                <Image
                  style={{ flex: 1 }}
                  source={{
                    uri: storage.from("event-photos").getPublicUrl(r.photo).data
                      .publicUrl,
                  }}
                  contentFit="cover"
                />
              )}
            </View>
          )}
          <View style={styles.actions}>
            {!(r.approximate && r.pinType === "animal") &&
              !!(r.coordinate || r.location.trim()) && (
                <SmallButton
                  label={tr("Get directions")}
                  onPress={() => open(r, true)}
                />
              )}
            <SmallButton
              label={tr("View details")}
              selected
              onPress={() => open(r)}
            />
          </View>
        </ListRow>
      ))}
      {!rows.length && (
        <Text style={styles.body}>
          {loading ? tr("Loading…") : tr("No locations match these filters.")}
        </Text>
      )}
    </FlowSection>
  );
}
