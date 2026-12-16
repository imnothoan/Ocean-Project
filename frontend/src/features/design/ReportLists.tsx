import { SearchHeader, SearchRow } from "./ScreenHeader";
import { StatusBadge, states } from "./ReportStatus";
import { tr, trCount, uiLocale } from "../../i18n/messages";
import { noticeKind, notificationBody, reviewNote } from "./notificationCopy";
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
import { applicationPage } from "./ApplicationStatus";
import { matchesQuery } from "./communityView";
import { result } from "./workflow";
import {
  markNotificationRead,
  type OceanNotification,
  type OceanReport,
} from "../../lib/services";
import { Image } from "expo-image";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";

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

// Notification inbox (230:2075). Kind, priority and pin come from the API when it
// sends them; otherwise they are derived from the existing notification rows.
// A volunteer-application row stays important even with the DB default priority.
function noticeImportant(n: OceanNotification) {
  if (n.title === "Volunteer application") return true;
  if (n.priority) return n.priority === "important";
  return !!n.report_id;
}

function noticeIcon(n: OceanNotification) {
  switch (noticeKind(n)) {
    case "volunteer":
      return n.body === "Application approved" ||
        n.title === "You're eligible for the test!"
        ? require("../../../assets/figma/mobile/notice-award.svg")
        : require("../../../assets/figma/mobile/notice-recruit.svg");
    case "recruit":
      return require("../../../assets/figma/mobile/notice-recruit.svg");
    case "thanks":
      return require("../../../assets/figma/mobile/notice-heart.svg");
    case "guideline":
    case "system":
      return require("../../../assets/figma/mobile/notice-guideline.svg");
    default:
      return null;
  }
}

function noticeTime(iso: string) {
  const created = new Date(iso);
  const minutes = Math.floor((Date.now() - created.getTime()) / 60000);
  if (minutes < 1) return tr("Just now");
  if (minutes < 60) return trCount(minutes, "{count} min ago", "{count} mins ago");
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return trCount(hours, "{count} hour ago", "{count} hours ago");
  const days = Math.floor(hours / 24);
  if (days === 1) return tr("Yesterday");
  if (days < 7) return trCount(days, "{count} day ago", "{count} days ago");
  return created.toLocaleDateString(uiLocale());
}

// The stored filter value stays "Alerts" (route 255:968 in reports.ts); Figma labels it "Important".
const inboxOptions = [
  ["255:964", "All", "All"],
  ["255:966", "Unread", "Unread"],
  ["255:968", "Alerts", "Important"],
] as const;

export function InboxFilters() {
  const { c } = useLiveData();
  const filter = c.values.inboxFilter || "All";

  return (
    <SearchHeader>
      <View style={inbox.filters}>
        {inboxOptions.map(([id, value, label]) => {
          const chosen = filter === value;
          return (
            <Pressable
              key={id}
              testID={id}
              accessibilityRole="button"
              accessibilityState={{ selected: chosen }}
              hitSlop={{ top: 4, bottom: 4 }}
              onPress={() => c.setValue("inboxFilter", value)}
              style={({ pressed }) => [
                inbox.chip,
                chosen && inbox.chipOn,
                pressed && inbox.pressed,
              ]}
            >
              <Text style={[inbox.chipText, chosen && inbox.chipTextOn]}>
                {tr(label)}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </SearchHeader>
  );
}

function NoticeHighlight() {
  return (
    <Svg style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs>
        <LinearGradient id="notice-highlight" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0.24" stopColor="#FFFFFF" />
          <Stop offset="0.86" stopColor="#EFFFFB" />
        </LinearGradient>
      </Defs>
      <Rect width="100%" height="100%" rx={18} fill="url(#notice-highlight)" />
    </Svg>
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

  // Pinned notices first; the API order (newest first) is kept otherwise.
  const rows = data.notifications
    .filter((n) =>
      filter === "Unread"
        ? !n.read_at
        : filter === "Alerts"
          ? noticeImportant(n)
          : true,
    )
    .sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned));

  return (
    <FlowSection top={128}>
      <View style={inbox.list}>
        {rows.map((n) => {
          const report = data.reports.find((r) => r.id === n.report_id);
          const path = report?.report_evidence?.[0]?.storage_path;
          const unread = !n.read_at;
          const pinned = !!n.pinned;
          const important = noticeImportant(n);
          const highlight = pinned || unread;
          const icon = noticeIcon(n);
          const body = notificationBody(n);
          const time = noticeTime(n.created_at);
          const state = unread ? tr("Unread") : tr("Read");
          const badge = pinned ? "PINNED" : important ? "IMPORTANT" : null;

          return (
            <Pressable
              key={n.id}
              accessibilityRole="button"
              accessibilityLabel={[
                tr(n.title),
                body,
                badge && tr(badge),
                time,
                state,
              ]
                .filter(Boolean)
                .join(", ")}
              style={({ pressed }) => [
                inbox.card,
                highlight && inbox.cardHighlight,
                pressed && inbox.pressed,
              ]}
              onPress={() =>
                c.run(async () => {
                  if (!n.read_at) result(await markNotificationRead(n.id));
                  c.setValue("notificationId", n.id);
                  c.setValue("reportId", n.report_id || "");
                  c.refresh('inbox');

                  const own = data.applications.find(
                    (a) => a.user_id === c.user?.id,
                  );
                  if (n.title === "Volunteer application") {
                    c.go(own?.status === "approved" ? "1335:4216" : "1335:4104");
                  } else if (
                    noticeKind(n) === "volunteer" &&
                    n.title === "You're eligible for the test!"
                  ) {
                    c.go("1335:4216");
                  } else if (noticeKind(n) === "recruit") c.go(applicationPage(own));
                  else c.go("230:2052");
                }, true)
              }
            >
              {highlight && <NoticeHighlight />}

              <View style={inbox.icon}>
                {path ? (
                  <ReportEvidence path={path} thumbnail />
                ) : icon ? (
                  <Image
                    accessible={false}
                    source={icon}
                    style={inbox.iconImage}
                    contentFit="contain"
                  />
                ) : (
                  <Image
                    accessible={false}
                    source={require("../../../assets/figma/mobile/93212.svg")}
                    style={{ width: 26, height: 26 }}
                    contentFit="contain"
                  />
                )}
              </View>

              <View style={inbox.info}>
                <Text style={inbox.title} numberOfLines={2}>
                  {tr(n.title)}
                </Text>
                <Text
                  style={[inbox.body, pinned && inbox.bodyPinned]}
                  numberOfLines={2}
                >
                  {body}
                </Text>
                <View style={inbox.meta}>
                  {badge && (
                    <View
                      style={[
                        inbox.badge,
                        pinned ? inbox.badgePinned : inbox.badgeImportant,
                      ]}
                    >
                      <Text
                        style={[
                          inbox.badgeText,
                          pinned
                            ? inbox.badgeTextPinned
                            : inbox.badgeTextImportant,
                        ]}
                      >
                        {tr(badge)}
                      </Text>
                    </View>
                  )}
                  <Text style={[inbox.metaText, unread && inbox.timeUnread]}>
                    {time}
                  </Text>
                  <View style={[inbox.dot, unread && inbox.dotUnread]} />
                  <Text style={[inbox.metaText, unread && inbox.stateUnread]}>
                    {state}
                  </Text>
                </View>
              </View>

              <Image
                accessible={false}
                source={require("../../../assets/figma/mobile/notice-chevron.svg")}
                style={inbox.chevron}
                contentFit="contain"
              />
            </Pressable>
          );
        })}
      </View>

      {!rows.length && (
        <View style={inbox.empty}>
          <Image
            accessible={false}
            source={require("../../../assets/figma/mobile/e7bb5.svg")}
            style={{ width: 60, height: 60 }}
          />
          <Text style={inbox.emptyText}>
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
    <View style={inbox.actions}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: !unread.length }}
        disabled={!unread.length}
        style={({ pressed }) => [
          inbox.markAll,
          !unread.length && { opacity: 0.5 },
          pressed && inbox.pressed,
        ]}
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
        <Text style={inbox.markAllText}>{tr("Mark all as read")}</Text>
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

// Notification inbox (Q - 45) only. Kept apart from the shared report styles above.
const inbox = StyleSheet.create({
  filters: { flexDirection: "row", gap: 10 },
  chip: {
    minHeight: 40,
    minWidth: 60,
    paddingHorizontal: 18,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "rgba(115,120,125,0.3)",
    backgroundColor: "#FFFFFF",
  },
  chipOn: {
    borderWidth: 0.5,
    borderColor: "#0186A8",
    backgroundColor: "rgba(67,196,214,0.7)",
  },
  chipText: {
    fontSize: 15,
    lineHeight: 20,
    color: "#2B2B2B",
    fontFamily: "AfacadFlux_400Regular",
  },
  chipTextOn: { color: "#FFFFFF", fontFamily: "AfacadFlux_700Bold" },
  pressed: { opacity: 0.75 },
  list: { gap: 16 },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    minHeight: 120,
    paddingVertical: 18,
    paddingLeft: 18,
    paddingRight: 16,
    borderRadius: 18,
    borderWidth: 0.5,
    borderColor: "rgba(8,7,7,0.2)",
    backgroundColor: "#FFFFFF",
    shadowColor: "#0C4A6E",
    shadowOpacity: 0.06,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  cardHighlight: { borderWidth: 1, borderColor: "#92DDE4" },
  icon: {
    width: 50,
    height: 50,
    alignSelf: "flex-start",
    borderRadius: 12,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#EAF8FB",
  },
  iconImage: { width: 50, height: 50 },
  info: { flex: 1, minWidth: 0, gap: 6 },
  title: {
    fontSize: 17,
    lineHeight: 22,
    color: "#0C4A6E",
    fontFamily: "AfacadFlux_700Bold",
  },
  body: {
    fontSize: 15,
    lineHeight: 20,
    color: "#60585F",
    fontFamily: "AfacadFlux_400Regular",
  },
  bodyPinned: { color: "#0370A4" },
  meta: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    columnGap: 8,
    rowGap: 6,
    marginTop: 4,
  },
  badge: {
    minHeight: 22,
    paddingHorizontal: 8,
    borderRadius: 6,
    justifyContent: "center",
  },
  badgePinned: { backgroundColor: "#BAE6FD" },
  badgeImportant: { backgroundColor: "#FFF5F5" },
  badgeText: {
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.3,
    fontFamily: "AfacadFlux_700Bold",
  },
  badgeTextPinned: { color: "#0C4A6E" },
  badgeTextImportant: { color: "#C53030" },
  metaText: {
    fontSize: 13,
    lineHeight: 18,
    color: "#A0AEC0",
    fontFamily: "AfacadFlux_700Bold",
  },
  timeUnread: { color: "#0284C7" },
  stateUnread: { color: "#35ABC9" },
  dot: { width: 3, height: 3, borderRadius: 2, backgroundColor: "#A0AEC0" },
  dotUnread: { backgroundColor: "#0284C7" },
  chevron: {
    width: 10.54,
    height: 6.25,
    transform: [{ rotate: "-90deg" }],
  },
  empty: { alignItems: "center", paddingVertical: 35, gap: 12 },
  emptyText: {
    fontSize: 15,
    lineHeight: 20,
    color: "#3F596B",
    fontFamily: "AfacadFlux_400Regular",
  },
  actions: { paddingHorizontal: 20, paddingTop: 8 },
  markAll: {
    minHeight: 48,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "#92DDE4",
    backgroundColor: "#F2FBFD",
    alignItems: "center",
    justifyContent: "center",
  },
  markAllText: {
    fontSize: 15,
    lineHeight: 20,
    color: "#0370A4",
    fontFamily: "AfacadFlux_700Bold",
  },
});
