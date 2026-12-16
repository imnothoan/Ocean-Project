import { states, statusLabel } from "./ReportStatus";
import { tr } from "../../i18n/messages";
import { useMemo, useRef, useState, type ComponentRef } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { Image } from "expo-image";
import { FlowSection, useLiveData } from "./live";
import { mapPin, periodLabel, visibleMapItems, type MapItem } from "./mapResults";
import { ReportEvidence } from "./ReportEvidence";
import { currentMapLocation } from "./FilterPanels";
import { albumCard, storage } from "../../lib/storage";

export function MapList() {
  const { c, data, loading } = useLiveData(),
    v = c.values;
  const all = useMemo(() => visibleMapItems(data, v, 'list'), [
    data.events, data.reports, data.observations, data.sharedPins,
    v.mapOrigin, v.mapLayer, v.mapSearch, v.mapDays, v.mapRadius,
    v.mapStatus, v.mapCategories, v.mapSeverity, v.mapSort,
  ]);
  const rows = all.filter((r) => !v.listStatus || r.status === v.listStatus);
  function open(row: MapItem, directions = false) {
    c.setValue(row.kind === "event" ? "eventId" : "reportId", row.id);
    c.setValue("mapKind", row.kind);
    c.setValue("evidenceIndex", "0");
    c.go(
      directions ? "403:3026" : row.kind === "event" ? "258:735" : "562:828",
    );
  }
  const [menu, setMenu] = useState<{ right: number; y: number; width: number }>();
  const screen = useWindowDimensions();
  const sortButton = useRef<ComponentRef<typeof View>>(null);
  const nearest = v.mapSort === "distance";
  function sortByDate() {
    c.setValue("mapSort", "");
  }
  function sortByDistance() {
    c.run(async () => {
      const location = await currentMapLocation();
      c.setValue("mapOrigin", location);
      c.setValue("mapSort", "distance");
    });
  }
  function choose(sort: () => void) {
    setMenu(undefined);
    sort();
  }
  return (
    <FlowSection top={128}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={s.chips}
      >
        {[
          ["", "All"],
          ["submitted", "Reported"],
          ["planned", "Event planned"],
          ["published observation", "Research"],
          ["resolved", "Cleaned up"],
        ].map(([key, title]) => {
          const selected = (v.listStatus || "") === key;
          return (
            <Pressable
              key={title}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => c.setValue("listStatus", key)}
              style={[s.chip, selected && s.chipOn]}
            >
              <Text style={[s.chipText, selected && s.chipTextOn]}>
                {tr(title) +
                  " (" +
                  (key ? all.filter((r) => r.status === key).length : all.length) +
                  ")"}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
      <View style={s.results}>
        <Text style={s.resultText} numberOfLines={2}>
          {v.mapRadius
            ? tr("Showing {count} locations within {radius} km", {
                count: rows.length,
                radius: v.mapRadius,
              })
            : tr("Showing {count} locations", { count: rows.length })}
        </Text>
        <Pressable
          ref={sortButton}
          accessibilityRole="button"
          accessibilityLabel={tr("Sort results")}
          accessibilityState={{ expanded: !!menu }}
          onPress={() =>
            sortButton.current?.measureInWindow((x, y, width, height) =>
              setMenu({ right: screen.width - x - width, y: y + height + 4, width }),
            )
          }
          style={s.sort}
        >
          <Text style={s.resultText}>
            {nearest ? tr("Nearest to you") : tr("By date")}
          </Text>
          <Image
            source={icons.chevron}
            tintColor="#2b2b2b"
            contentFit="contain"
            style={s.chevron}
          />
        </Pressable>
      </View>
      <Modal
        transparent
        animationType="none"
        visible={!!menu}
        onRequestClose={() => setMenu(undefined)}
      >
        <Pressable
          style={StyleSheet.absoluteFill}
          accessibilityLabel={tr("Close")}
          onPress={() => setMenu(undefined)}
        />
        {menu && (
          <View
            accessibilityRole="menu"
            style={[s.menu, { top: menu.y, right: menu.right, minWidth: menu.width }]}
          >
            {(
              [
                ["By date", !nearest, sortByDate],
                ["Nearest to you", nearest, sortByDistance],
              ] as const
            ).map(([label, selected, sort]) => (
              <Pressable
                key={label}
                accessibilityRole="menuitem"
                accessibilityState={{ selected }}
                onPress={() => choose(sort)}
                style={[s.menuItem, selected && s.chipOn]}
              >
                <Text numberOfLines={1} style={[s.resultText, s.menuText, selected && s.chipTextOn]}>
                  {tr(label)}
                </Text>
              </Pressable>
            ))}
          </View>
        )}
      </Modal>
      <View style={s.list}>
        {rows.map((r) => {
          const badge = badgeFor(r);
          const directions =
            !(r.approximate && r.pinType === "animal") &&
            !!(r.coordinate || r.location.trim());
          return (
            <View key={r.kind + r.id} style={s.card}>
              <View style={s.top}>
                <View
                  style={[
                    s.thumb,
                    !r.photo && { backgroundColor: mapPin(r).color + "33" },
                  ]}
                >
                  {!!r.photo &&
                    (r.kind === "report" ? (
                      <ReportEvidence path={r.photo} thumbnail />
                    ) : (
                      <Image
                        style={StyleSheet.absoluteFill}
                        source={{
                          uri: albumCard(
                            storage.from("event-photos").getPublicUrl(r.photo).data
                              .publicUrl,
                          ),
                        }}
                        contentFit="cover"
                      />
                    ))}
                </View>
                <View style={s.info}>
                  <View
                    style={[
                      s.badge,
                      { backgroundColor: badge.tint, borderColor: badge.edge },
                    ]}
                  >
                    <View style={[s.dot, { backgroundColor: badge.dot }]} />
                    <Text style={s.badgeText} numberOfLines={1}>
                      {badge.label.toLocaleUpperCase()}
                    </Text>
                  </View>
                  <Text style={s.name} numberOfLines={2}>
                    {r.kind === "report"
                      ? r.pinType === "animal"
                        ? tr("Rare marine species")
                        : r.pinType === "pollution"
                          ? tr("Pollution & waste")
                          : tr(r.title)
                      : tr(r.title)}
                  </Text>
                  <View style={s.meta}>
                    {r.distance != null && (
                      <View style={s.metaItem}>
                        <Image
                          source={icons.pin}
                          tintColor="#2b2b2b"
                          contentFit="contain"
                          style={s.pin}
                        />
                        <Text style={s.small}>
                          {tr("{distance} km away", {
                            distance:
                              (r.approximate ? "≈ " : "") + r.distance.toFixed(1),
                          })}
                        </Text>
                      </View>
                    )}
                    <View style={s.metaItem}>
                      <Image
                        source={icons.clock}
                        tintColor="#2b2b2b"
                        contentFit="contain"
                        style={s.clock}
                      />
                      <Text style={s.small}>{periodLabel(r.date)}</Text>
                    </View>
                  </View>
                  <Text style={s.small} numberOfLines={2}>
                    {[
                      r.kind === "report" && r.pinType === "animal" && !r.approximate
                        ? tr(r.title)
                        : categoryLabel(r.category),
                      r.approximate || r.kind === "observation"
                        ? tr(r.location)
                        : r.location,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </Text>
                </View>
              </View>
              <View style={s.buttons}>
                {directions && (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => open(r, true)}
                    style={[s.button, s.outline]}
                  >
                    <Text style={[s.buttonText, s.outlineText]}>
                      {tr("Get directions")}
                    </Text>
                  </Pressable>
                )}
                <Pressable
                  accessibilityRole="button"
                  onPress={() => open(r)}
                  style={[s.button, s.filled]}
                >
                  <Text style={[s.buttonText, s.filledText]}>
                    {tr("View details")}
                  </Text>
                </Pressable>
              </View>
            </View>
          );
        })}
        {!rows.length &&
          (loading ? (
            <View
              style={s.card}
              accessibilityRole="progressbar"
              accessibilityLabel={tr("Loading…")}
            >
              <View style={s.top}>
                <View style={[s.thumb, s.skeleton]} />
                <View style={[s.info, { gap: 8 }]}>
                  <View style={[s.skeleton, { width: 80, height: 20, borderRadius: 18 }]} />
                  <View style={[s.skeleton, { width: "80%", height: 16, borderRadius: 4 }]} />
                  <View style={[s.skeleton, { width: "60%", height: 12, borderRadius: 4 }]} />
                </View>
              </View>
              <Text style={[s.small, s.center]}>{tr("Loading…")}</Text>
            </View>
          ) : (
            <View style={s.empty}>
              <Text style={[s.resultText, s.center]}>
                {tr("No locations match these filters.")}
              </Text>
              {!!v.listStatus && (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => c.setValue("listStatus", "")}
                  style={[s.button, s.outline, s.emptyButton]}
                >
                  <Text style={[s.buttonText, s.outlineText]}>{tr("Show all")}</Text>
                </Pressable>
              )}
            </View>
          ))}
      </View>
    </FlowSection>
  );
}

const icons = {
  pin: require("../../../assets/figma/mobile/d91ff.svg"),
  clock: require("../../../assets/figma/mobile/3cc1d.svg"),
  chevron: require("../../../assets/figma/mobile/4abfc.svg"),
};

// Waste categories arrive joined ("Plastic, Industrial"); translate each stored value.
function categoryLabel(category: string) {
  return category
    .split(", ")
    .map((part) => tr(part))
    .join(", ");
}

// Figma 403:2866 badges: REPORTED, EVENT PLANNED and CLEANED UP. Other states keep their app colours.
function badgeFor(r: MapItem) {
  switch (r.status) {
    case "submitted":
      return { label: tr("Reported"), tint: "#eb464d33", edge: "#ae232766", dot: "#e15b5b" };
    case "planned":
      return { label: tr("Event planned"), tint: "#fec96833", edge: "#fec96866", dot: "#fec968" };
    case "resolved":
      return { label: tr("Cleaned up"), tint: "#178b7233", edge: "#178b7299", dot: "#178b72" };
    case "published observation":
      return { label: tr("Research"), tint: "#356c9822", edge: "#356c9866", dot: "#356c98" };
    case "reviewing":
    case "rejected": {
      const state = states[r.status];
      return { label: statusLabel(r.status), tint: state.tint, edge: state.ink + "66", dot: state.ink };
    }
    default:
      return { label: statusLabel(r.status), tint: "#f1f5f7", edge: "#00000033", dot: "#8aa0ab" };
  }
}

const s = StyleSheet.create({
  chips: { gap: 8, paddingVertical: 2 },
  chip: {
    height: 32,
    paddingHorizontal: 14,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#00000033",
    backgroundColor: "#ffffffcc",
    justifyContent: "center",
  },
  chipOn: { backgroundColor: "#e0f6f8", borderColor: "#43c4d633" },
  chipText: { fontFamily: "AfacadFlux_400Regular", fontSize: 14, color: "#2b2b2b" },
  chipTextOn: { fontFamily: "AfacadFlux_700Bold", color: "#4da6b2" },
  results: {
    marginTop: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  resultText: {
    fontFamily: "AfacadFlux_400Regular",
    fontSize: 14,
    lineHeight: 20,
    color: "#2b2b2b",
    flexShrink: 1,
  },
  sort: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minHeight: 25,
    paddingHorizontal: 8,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#0000001f",
    backgroundColor: "#d9d9d94d",
  },
  chevron: { width: 10, height: 6 },
  menu: {
    position: "absolute",
    padding: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#0000001f",
    backgroundColor: "#fff",
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  menuItem: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 6 },
  menuText: { flexShrink: 0 },
  list: { marginTop: 12, gap: 20 },
  card: {
    padding: 16,
    gap: 14,
    borderRadius: 16,
    borderWidth: 0.4,
    borderColor: "#00000033",
    backgroundColor: "#fff",
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  top: { flexDirection: "row", gap: 20 },
  thumb: {
    width: 84,
    height: 84,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: "#0000004d",
    overflow: "hidden",
  },
  info: { flex: 1, gap: 4 },
  badge: {
    alignSelf: "flex-start",
    maxWidth: "100%",
    height: 20,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingLeft: 6,
    paddingRight: 10,
    borderRadius: 18,
    borderWidth: 1,
  },
  dot: {
    width: 13,
    height: 13,
    borderRadius: 7,
    borderWidth: 1,
    borderColor: "#00000040",
  },
  badgeText: { fontFamily: "AfacadFlux_400Regular", fontSize: 10, color: "#000", flexShrink: 1 },
  name: {
    marginTop: 4,
    fontFamily: "AfacadFlux_700Bold",
    fontSize: 16,
    lineHeight: 20,
    color: "#0f172a",
  },
  meta: { flexDirection: "row", flexWrap: "wrap", columnGap: 10, rowGap: 2 },
  metaItem: { flexDirection: "row", alignItems: "center", gap: 4 },
  pin: { width: 9, height: 11 },
  clock: { width: 11, height: 11 },
  small: { fontFamily: "AfacadFlux_400Regular", fontSize: 12, lineHeight: 17, color: "#2b2b2b" },
  buttons: { flexDirection: "row", gap: 11 },
  button: {
    flex: 1,
    minHeight: 31,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 8,
  },
  outline: { borderWidth: 1, borderColor: "#0186a8", backgroundColor: "#fff" },
  filled: { backgroundColor: "#43c4d6" },
  buttonText: { fontFamily: "AfacadFlux_700Bold", fontSize: 12, textAlign: "center" },
  outlineText: { color: "#0186a8" },
  filledText: { color: "#fff" },
  skeleton: { backgroundColor: "#e8eef1" },
  center: { textAlign: "center" },
  empty: {
    alignItems: "center",
    gap: 12,
    paddingVertical: 32,
    paddingHorizontal: 16,
    borderRadius: 16,
    borderWidth: 0.4,
    borderColor: "#00000033",
  },
  emptyButton: { flex: 0, alignSelf: "center", paddingHorizontal: 20 },
});
