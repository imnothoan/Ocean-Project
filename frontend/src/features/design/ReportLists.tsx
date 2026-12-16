import { SearchHeader, SearchRow } from "./ScreenHeader";
import { StatusBadge, states } from "./ReportStatus";
import { tr, uiLocale } from "../../i18n/messages";
import { notificationBody, reviewNote } from "./notificationCopy";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { FlowSection, ListRow, SmallButton, styles, useLiveData } from "./live";
import { ReportEvidence } from "./ReportEvidence";
import { matchesQuery } from "./communityView";
import { result } from "./workflow";
import { markNotificationRead, type OceanReport } from "../../lib/services";
import { Image } from "expo-image";

const filters = [
  ["All", "253:465", "All"],
  ["submitted", "253:468", states.submitted.label],
  ["reviewing", "filter-reviewing", states.reviewing.label],
  ["resolved", "253:471", states.resolved.label],
  ["rejected", "filter-rejected", states.rejected.label],
] as const;
const severity = [
  ["All", "292:4029", "All Severity"],
  ["Urgent", "292:4030", "Urgent"],
  ["Moderate", "292:4031", "Moderate"],
  ["Low", "filter-low", "Low"],
] as const;

export function ReportFilters({
  moderation = false,
}: {
  moderation?: boolean;
}) {
  const { c } = useLiveData();
  const selection = moderation ? "modSeverity" : "historyFilter";
  const search = tr("Search title, ID, or area");
  const { height, fontScale } = useWindowDimensions();
  const compact = fontScale > 1.3 || height < 560;

  const options = (
    <View
      style={[
        styles.actions,
        (!moderation || compact) && { flexWrap: "nowrap" },
      ]}
    >
      {(moderation ? severity : filters).map(([key, id, label]) => {
        const chosen = (c.values[selection] || "All") === key;
        return (
          <Pressable
            key={key}
            testID={id}
            accessibilityRole="button"
            accessibilityState={{ selected: chosen }}
            onPress={() => c.setValue(selection, key)}
            style={[
              s.filter,
              chosen && s.selected,
              !moderation && s.historyFilter,
              !moderation && chosen && s.historySelected,
            ]}
          >
            <Text
              style={[
                s.label,
                !moderation && s.historyFilterText,
                chosen && s.on,
              ]}
            >
              {tr(label)}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );

  return (
    <SearchHeader>
      {moderation ? (
        <SearchRow
          id="292:4025"
          label={search}
          placeholder={search}
          value={c.values.modSearch}
          change={(text) => c.setValue("modSearch", text)}
        />
      ) : (
        <>
          <Text style={s.historyHeading}>
            {tr("Your impact, in one place")}
          </Text>
          <Text style={s.historySubtitle}>
            {tr("Follow your reports and community impact.")}
          </Text>
          <Text style={s.historyKicker}>{tr("FILTER BY STATUS")}</Text>
        </>
      )}

      {!moderation || compact ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {options}
        </ScrollView>
      ) : (
        options
      )}
    </SearchHeader>
  );
}

export function ReportHistory({
  moderation = false,
}: {
  moderation?: boolean;
}) {
  const { c, data, loading } = useLiveData();
  const { values: v } = c;

  const usersReports = data.reports.filter((r) => r.owner_id === c.user?.id);

  const rows = moderation
    ? data.reports.filter(
        (r) =>
          ["submitted", "reviewing"].includes(r.status) &&
          matchesQuery(v.modSearch || "", r.title, r.location, r.id) &&
          (!v.modSeverity ||
            v.modSeverity === "All" ||
            (v.modSeverity === "Urgent"
              ? ["High", "Critical", "Urgent"].includes(
                  r.details?.severity || "",
                )
              : r.details?.severity === v.modSeverity)),
      )
    : usersReports.filter(
        (r) =>
          !v.historyFilter ||
          v.historyFilter === "All" ||
          r.status === v.historyFilter,
      );

  const open = (row: OceanReport) => {
    c.setValue("reportId", row.id);
    c.setValue("rejectReason", "");
    c.setValue("evidenceIndex", "0");
    c.go(moderation ? "692:816" : "1249:216");
  };

  return (
    <FlowSection top={120}>
      {moderation && (
        <Text style={styles.body}>
          {tr("{length} reports awaiting review", { length: rows.length })}
        </Text>
      )}

      {rows.map((r) => {
        const path = r.report_evidence?.[0]?.storage_path;
        const status = states[r.status];
        const description = [
          r.location,
          new Date(r.created_at).toLocaleDateString(uiLocale()),
        ]
          .filter(Boolean)
          .join(" · ");

        return moderation ? (
          <ListRow
            key={r.id}
            title={r.title}
            description={[
              description,
              r.details?.severity ? tr(r.details.severity) : "",
            ]
              .filter(Boolean)
              .join(" · ")}
            onPress={() => open(r)}
          >
            <StatusBadge status={r.status} />
          </ListRow>
        ) : (
          <Pressable
            key={r.id}
            accessibilityRole="button"
            onPress={() => open(r)}
            style={s.historyCard}
          >
            <View style={s.historyImage}>
              {path ? (
                <ReportEvidence path={path} thumbnail />
              ) : (
                <Text style={s.historyMeta}>{tr("No photo evidence")}</Text>
              )}
            </View>

            <View style={s.historyInfo}>
              <Text style={s.historyTitle}>{r.title}</Text>
              <Text style={s.historyMeta}>{description}</Text>

              <View style={[s.historyBadge, { backgroundColor: status.tint }]}>
                <Text style={[s.historyBadgeText, { color: status.ink }]}>
                  {tr(status.label)}
                </Text>
              </View>
            </View>

            <Image
              accessible={false}
              source={require("../../../assets/figma/mobile/23a5d.svg")}
              style={{ width: 18, height: 18 }}
            />
          </Pressable>
        );
      })}

      {!rows.length && (
        <Text style={styles.body}>
          {loading
            ? tr("Loading reports…")
            : moderation &&
                !v.modSearch &&
                (!v.modSeverity || v.modSeverity === "All")
              ? tr("No pending reports.")
              : tr("No reports match this filter.")}
        </Text>
      )}
    </FlowSection>
  );
}

export function ReportHistoryActions() {
  const { c } = useLiveData();

  return (
    <View style={{ paddingHorizontal: 20, gap: 10 }}>
      <View style={s.historyNote}>
        <View style={s.historyNoteIcon}>
          <Image
            accessible={false}
            source={require("../../../assets/figma/mobile/93212.svg")}
            style={{ width: 20, height: 20 }}
          />
        </View>

        <View style={{ flex: 1 }}>
          <Text style={s.historyTitle}>{tr("Status updates")}</Text>
          <Text style={s.historyMeta}>
            {tr("You'll be notified after review.")}
          </Text>
        </View>
      </View>

      <Pressable
        accessibilityRole="button"
        style={s.historyButton}
        onPress={() => c.go("230:1093")}
      >
        <Text style={s.historyButtonText}>{tr("Create new report")}</Text>
      </Pressable>
    </View>
  );
}

export function ReportTimeline() {
  const { c, data, loading } = useLiveData();

  const report = data.reports.find((r) => r.id === c.values.reportId);

  if (!report) {
    return (
      <FlowSection top={128}>
        <Text style={styles.body}>
          {loading ? tr("Loading report…") : tr("Report unavailable.")}
        </Text>
      </FlowSection>
    );
  }

  const history = report.report_status_history || [];
  const path = report.report_evidence?.[0]?.storage_path;

  const finished = report.status === "resolved" || report.status === "rejected";

  const reviewed =
    report.status === "reviewing" ||
    history.some((item) => item.status === "reviewing");

  const stages: OceanReport["status"][] = ["submitted"];

  if (!finished || reviewed) {
    stages.push("reviewing");
  }

  stages.push(finished ? report.status : "resolved");

  return (
    <FlowSection top={122} padding={24}>
      <Text style={s.trackerHeading}>{tr("Track your report")}</Text>

      <Text style={styles.body}>
        {tr("See the latest status and progress.")}
      </Text>

      <Pressable
        testID="1249:233"
        accessibilityRole="button"
        onPress={c.binding.actions["1249:233"]}
        style={s.trackerSummary}
      >
        {!!path && (
          <View style={s.trackerPhoto}>
            <ReportEvidence path={path} thumbnail />
          </View>
        )}

        <View style={s.details}>
          <Text style={styles.body}>{tr("Report ID")}</Text>

          <Text style={s.trackerId}>{report.id.slice(0, 8).toUpperCase()}</Text>

          <Text style={s.trackerDate}>
            {new Date(report.created_at).toLocaleString(uiLocale())}
          </Text>
        </View>
      </Pressable>

      {stages.map((stage, index) => {
        const entry = history.find((item) => item.status === stage);

        const current = report.status === stage;

        const reached = stage === "submitted" || !!entry || current;

        const done = reached && (stage === "submitted" || !current || finished);

        const label =
          stage === "submitted"
            ? tr("Submitted")
            : stage === "resolved" && !finished
              ? tr("Review outcome")
              : tr(states[stage].label);

        const date =
          entry?.created_at || (stage === "submitted" ? report.created_at : "");

        return (
          <View key={stage} style={s.trackerStep}>
            <View style={s.trackerRail}>
              {index < stages.length - 1 && (
                <View
                  style={[
                    s.trackerLine,
                    reached && {
                      backgroundColor: "#43C4D6",
                    },
                  ]}
                />
              )}

              <View
                style={[
                  s.trackerDot,
                  reached && s.trackerReached,
                  current && { borderColor: "#43C4D6" },
                  stage === "rejected" && {
                    backgroundColor: "#C84B58",
                    borderColor: "#C84B58",
                  },
                ]}
              >
                {done && (
                  <Text style={s.trackerCheck}>
                    {stage === "rejected" ? "×" : "✓"}
                  </Text>
                )}
              </View>
            </View>

            <View style={[s.trackerStepContent, current && s.trackerCurrent]}>
              <Text style={styles.title}>{label}</Text>

              <Text style={styles.body}>
                {date
                  ? new Date(date).toLocaleString(uiLocale())
                  : reached
                    ? tr(states[stage].hint)
                    : tr("Not started")}
              </Text>

              {!!entry?.note && (
                <Text style={styles.body}>{reviewNote(entry.note)}</Text>
              )}
            </View>
          </View>
        );
      })}

      <View style={s.trackerNotice}>
        <View style={s.trackerBadge}>
          <Text style={s.noticeCheck}>✓</Text>
        </View>

        <View style={s.details}>
          <Text style={styles.title}>{tr("Status updates")}</Text>

          <Text style={styles.body}>{tr(states[report.status].hint)}</Text>
        </View>
      </View>

      {!!report.report_followups?.length && (
        <Text style={styles.heading}>{tr("Follow-up")}</Text>
      )}

      {(report.report_followups || []).map((f, i) => (
        <ListRow
          key={f.created_at + i}
          title={f.note || tr("Photo update")}
          description={new Date(f.created_at).toLocaleString(uiLocale())}
        >
          {!!f.evidence_path && (
            <View style={{ height: 140 }}>
              <ReportEvidence path={f.evidence_path} />
            </View>
          )}
        </ListRow>
      ))}
    </FlowSection>
  );
}

export function InboxFilters() {
  const { c } = useLiveData();
  const filter = c.values.inboxFilter || "All";

  const options = [
    ["255:964", "All"],
    ["255:966", "Unread"],
    ["255:968", "Alerts"],
  ] as const;

  return (
    <SearchHeader>
      <Text style={s.historyHeading}>{tr("Stay up to date")}</Text>
      <Text style={s.historySubtitle}>
        {tr("Your reports and nearby environmental alerts.")}
      </Text>

      <View style={{ flexDirection: "row", gap: 8, marginTop: 5 }}>
        {options.map(([id, label]) => (
          <Pressable
            key={id}
            testID={id}
            accessibilityRole="button"
            accessibilityState={{ selected: filter === label }}
            onPress={() => c.setValue("inboxFilter", label)}
            style={[
              s.filter,
              s.historyFilter,
              { flex: 1, alignItems: "center" },
              filter === label && s.historySelected,
            ]}
          >
            <Text
              style={[s.label, s.historyFilterText, filter === label && s.on]}
            >
              {tr(label)}
            </Text>
          </Pressable>
        ))}
      </View>
    </SearchHeader>
  );
}

export function ReportTrackerActions() {
  const { c, data } = useLiveData();

  const report = data.reports.find((r) => r.id === c.values.reportId);

  if (!report) return null;

  const owner = report.owner_id === c.user?.id;
  const actions: { label: string; destination: string }[] = [];

  if (owner && report.status === "submitted") {
    actions.push({
      label: "Edit report",
      destination: "1253:343",
    });
  }

  if (owner && report.status === "rejected") {
    actions.push({
      label: "Create new report",
      destination: "230:1093",
    });
  }

  if (report.status === "resolved") {
    actions.push({
      label: "View impact",
      destination: "1253:517",
    });
  }

  if (owner && report.status !== "submitted") {
    actions.push({
      label: "Add follow-up evidence",
      destination: "1253:427",
    });
  }

  if (!actions.length) return null;

  return (
    <View style={s.trackerActions}>
      {actions.map((action, index) => (
        <Pressable
          key={action.destination}
          accessibilityRole="button"
          onPress={() => c.go(action.destination)}
          style={[s.trackerButton, index > 0 && { backgroundColor: "#ADE4EF" }]}
        >
          <Text
            style={[s.trackerButtonText, index > 0 && { color: "#123E4A" }]}
          >
            {tr(action.label)}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

export function ReportInbox() {
  const { c, data, loading } = useLiveData();
  const filter = c.values.inboxFilter;

  const rows = data.notifications.filter((n) =>
    filter === "Unread"
      ? !n.read_at
      : filter === "Alerts"
        ? !!n.report_id
        : true,
  );

  return (
    <FlowSection top={120}>
      {rows.map((n) => {
        const report = data.reports.find((r) => r.id === n.report_id);
        const path = report?.report_evidence?.[0]?.storage_path;

        return (
          <Pressable
            key={n.id}
            accessibilityRole="button"
            style={[
              s.historyCard,
              { minHeight: 98 },
              !n.read_at && { backgroundColor: "#EAF8FB" },
            ]}
            onPress={() =>
              c.run(async () => {
                if (!n.read_at) result(await markNotificationRead(n.id));
                c.setValue("notificationId", n.id);
                c.setValue("reportId", n.report_id || "");
                c.refresh('inbox');

                if (n.title === "Volunteer application") {
                  const own = data.applications.find(
                    (a) => a.user_id === c.user?.id,
                  );
                  c.go(own?.status === "approved" ? "1335:4216" : "1335:4104");
                } else c.go("230:2052");
              }, true)
            }
          >
            <View style={[s.historyImage, { width: 72, height: 72 }]}>
              {path ? (
                <ReportEvidence path={path} thumbnail />
              ) : (
                <Image
                  accessible={false}
                  source={
                    n.report_id
                      ? require("../../../assets/figma/mobile/93212.svg")
                      : require("../../../assets/figma/mobile/e7bb5.svg")
                  }
                  style={{ width: 30, height: 30 }}
                  contentFit="contain"
                />
              )}
            </View>

            <View style={s.historyInfo}>
              <Text style={s.historyTitle}>{tr(n.title)}</Text>
              <Text style={s.historyMeta}>{notificationBody(n)}</Text>
              <Text style={s.historyMeta}>
                {new Date(n.created_at).toLocaleDateString(uiLocale())}
                {!n.read_at && ` · ${tr("Unread")}`}
              </Text>
            </View>
          </Pressable>
        );
      })}

      {!rows.length && (
        <View style={{ alignItems: "center", paddingVertical: 35, gap: 12 }}>
          <Image
            accessible={false}
            source={require("../../../assets/figma/mobile/e7bb5.svg")}
            style={{ width: 60, height: 60 }}
          />
          <Text style={s.historyMeta}>
            {loading
              ? tr("Loading notifications…")
              : tr("No notifications in this view.")}
          </Text>
        </View>
      )}
    </FlowSection>
  );
}

export function InboxActions() {
  const { c, data } = useLiveData();
  const unread = data.notifications.filter((n) => !n.read_at);

  return (
    <View style={{ paddingHorizontal: 20 }}>
      <Pressable
        accessibilityRole="button"
        disabled={!unread.length}
        style={[s.historyButton, !unread.length && { opacity: 0.5 }]}
        onPress={() =>
          c.run(async () => {
            try {
              for (const n of unread) result(await markNotificationRead(n.id));
            } finally {
              c.refresh('inbox');
            }
          }, true)
        }
      >
        <Text style={s.historyButtonText}>{tr("Mark all as read")}</Text>
      </Pressable>
    </View>
  );
}

const s = StyleSheet.create({
  kicker: {
    fontSize: 14,
    fontFamily: "AfacadFlux_700Bold",
    color: "#426171",
    letterSpacing: 0.5,
  },
  filter: {
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 13,
    borderRadius: 22,
    backgroundColor: "#eaf4f7",
  },
  selected: { backgroundColor: "#046e84" },
  label: { color: "#14546a", fontFamily: "AfacadFlux_700Bold", fontSize: 16 },
  on: { color: "#fff" },
  summary: {
    padding: 16,
    borderRadius: 20,
    gap: 12,
    backgroundColor: "#f0f8fb",
  },
  row: { flexDirection: "row", gap: 12, alignItems: "center" },
  details: { flex: 1, gap: 4 },
  name: {
    fontFamily: "AfacadFlux_700Bold",
    color: "#123144",
    fontSize: 21,
    lineHeight: 26,
  },
  evidence: {
    width: 72,
    height: 76,
    overflow: "hidden",
    borderRadius: 14,
    backgroundColor: "#deedf3",
    justifyContent: "center",
  },
  message: {
    color: "#244858",
    fontFamily: "AfacadFlux_400Regular",
    fontSize: 17,
    lineHeight: 22,
  },
  reference: {
    minHeight: 44,
    gap: 2,
    borderTopWidth: 1,
    borderTopColor: "#cce0e9",
    paddingTop: 10,
  },
  step: { flexDirection: "row", gap: 12 },
  rail: { width: 18, alignItems: "center", paddingTop: 5 },
  marker: { width: 12, height: 12, borderRadius: 6 },
  line: {
    position: "absolute",
    top: 10,
    bottom: -18,
    width: 2,
    backgroundColor: "#c5dce3",
  },
  event: { flex: 1, gap: 4, paddingBottom: 12 },

  historyHeading: {
    fontSize: 23,
    color: "#091727",
    fontFamily: "AfacadFlux_700Bold",
  },
  historySubtitle: {
    fontSize: 14,
    lineHeight: 18,
    color: "#3F596B",
    fontFamily: "AfacadFlux_400Regular",
  },
  historyKicker: {
    fontSize: 12,
    color: "#3F596B",
    marginTop: 8,
    fontFamily: "AfacadFlux_600SemiBold",
  },
  historyFilter: {
    minHeight: 31,
    paddingHorizontal: 15,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#D8E5EC",
    backgroundColor: "#fff",
  },
  historySelected: {
    backgroundColor: "#43C4D6",
    borderColor: "#43C4D6",
  },
  historyFilterText: {
    fontSize: 13,
    fontFamily: "AfacadFlux_600SemiBold",
  },
  historyCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 10,
    minHeight: 108,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#D8E5EC",
    backgroundColor: "#fff",
  },
  historyImage: {
    width: 88,
    height: 88,
    overflow: "hidden",
    borderRadius: 10,
    backgroundColor: "#EAF8FB",
    justifyContent: "center",
    alignItems: "center",
  },
  historyInfo: {
    flex: 1,
    minWidth: 0,
    gap: 6,
  },
  historyTitle: {
    fontSize: 16,
    color: "#091727",
    fontFamily: "AfacadFlux_700Bold",
  },
  historyMeta: {
    fontSize: 12,
    lineHeight: 15,
    color: "#3F596B",
    fontFamily: "AfacadFlux_400Regular",
  },
  historyBadge: {
    alignSelf: "flex-start",
    borderRadius: 16,
    paddingHorizontal: 13,
    paddingVertical: 4,
  },
  historyBadgeText: {
    fontSize: 12,
    fontFamily: "AfacadFlux_600SemiBold",
  },
  historyNote: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 12,
    borderRadius: 14,
    backgroundColor: "#EAF8FB",
  },
  historyNoteIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#CFF3FA",
    alignItems: "center",
    justifyContent: "center",
  },
  historyButton: {
    minHeight: 46,
    marginTop: 10,
    borderRadius: 23,
    backgroundColor: "#43C4D6",
    alignItems: "center",
    justifyContent: "center",
  },
  historyButtonText: {
    color: "#fff",
    fontSize: 16,
    fontFamily: "AfacadFlux_600SemiBold",
  },
  trackerHeading: {
    ...styles.heading,
    fontSize: 24,
    marginTop: 0,
  },

  trackerSummary: {
    ...styles.row,
    flexDirection: "row",
    alignItems: "center",
    padding: 10,
    gap: 12,
    borderRadius: 14,
  },

  trackerPhoto: {
    width: 108,
    height: 80,
    borderRadius: 10,
    overflow: "hidden",
    backgroundColor: "#EAF8FB",
  },

  trackerId: {
    fontFamily: "AfacadFlux_700Bold",
    fontSize: 19,
    color: "#091727",
  },

  trackerDate: {
    ...styles.body,
    fontSize: 12,
  },

  trackerStep: {
    flexDirection: "row",
    gap: 8,
    minHeight: 62,
  },

  trackerRail: {
    width: 25,
    alignItems: "center",
    paddingTop: 12,
    position: "relative",
  },

  trackerLine: {
    position: "absolute",
    top: 28,
    bottom: -8,
    width: 2,
    backgroundColor: "#D8E5EC",
  },

  trackerDot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: "#B8C9CE",
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },

  trackerReached: {
    backgroundColor: "#43C4D6",
    borderColor: "#43C4D6",
  },

  trackerCheck: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "bold",
  },

  trackerStepContent: {
    flex: 1,
    padding: 10,
    borderRadius: 10,
    gap: 2,
  },

  trackerCurrent: {
    backgroundColor: "#E4F6F8",
  },

  trackerNotice: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 12,
    borderRadius: 12,
    backgroundColor: "#E4F6EF",
  },

  trackerBadge: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#D0F1E4",
    alignItems: "center",
    justifyContent: "center",
  },

  noticeCheck: {
    color: "#189F83",
    fontSize: 22,
    fontWeight: "bold",
  },

  trackerActions: {
    paddingHorizontal: 24,
    paddingBottom: 4,
    gap: 8,
  },

  trackerButton: {
    minHeight: 46,
    borderRadius: 23,
    backgroundColor: "#43C4D6",
    alignItems: "center",
    justifyContent: "center",
    padding: 8,
  },

  trackerButtonText: {
    ...styles.title,
    color: "#FFFFFF",
  },
});
