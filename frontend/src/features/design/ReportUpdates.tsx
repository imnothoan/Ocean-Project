import { tr, uiLocale } from "../../i18n/messages";
import { notificationBody, reviewNote } from "./notificationCopy";
import { Image } from "expo-image";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { StatusBadge, statusLabel } from "./ReportStatus";
import { DetailPage } from "./DetailPage";
import { ReportEvidence } from "./ReportEvidence";
import { FlowSection, styles, useLiveData } from "./live";
import { shareText } from "./share";
import { Frame } from "./components";
import { useSafeAreaInsets } from "react-native-safe-area-context";

function Action({
  label,
  onPress,
  id,
  secondary = false,
}: {
  label: string;
  onPress: () => void;
  id?: string;
  secondary?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      testID={id}
      style={[s.button, secondary && s.secondary]}
      onPress={onPress}
    >
      <Text style={[s.buttonText, !secondary && { color: "#FFFFFF" }]}>
        {label}
      </Text>
    </Pressable>
  );
}

function Photo({ path, caption }: { path: string; caption?: string }) {
  return (
    <View style={s.photoCard}>
      <View style={s.photo}>
        <ReportEvidence path={path} />
      </View>
      {!!caption && <Text style={s.caption}>{caption}</Text>}
    </View>
  );
}

export function NotificationDetail() {
  const { c, data, loading } = useLiveData();
  const insets = useSafeAreaInsets();

  const notice = data.notifications.find(
    (n) => n.id === c.values.notificationId,
  );
  const report = data.reports.find((r) => r.id === notice?.report_id);
  const evidence = report?.report_evidence?.[0]?.storage_path;
  const details = report?.details;

  const isPollution = report?.category === "pollution";
  const isAnimal = report?.category === "animal";
  const highRisk =
    isPollution && ["High", "Critical"].includes(details?.severity || "");

  const canViewLocation =
    !isAnimal ||
    report?.owner_id === c.user?.id ||
    c.user?.app_metadata?.role === "admin";

  const hasLocation = !!report?.location && canViewLocation;

  const waste = details?.waste
    ?.split("|")
    .filter(Boolean)
    .map((type) => tr(type))
    .join(", ");

  const observedAt = details?.observedAt;

  const fields = [
    {
      label: "Location",
      value: canViewLocation ? report?.location : undefined,
    },
    { label: "Waste type", value: isPollution ? waste : undefined },
    {
      label: "Severity",
      value:
        isPollution && details?.severity ? tr(details.severity) : undefined,
    },
    {
      label: "Species",
      value: isAnimal && details?.species ? tr(details.species) : undefined,
    },
    {
      label: "Observed at",
      value:
        isAnimal && observedAt && Number.isFinite(Date.parse(observedAt))
          ? new Date(observedAt).toLocaleString(uiLocale())
          : undefined,
    },
  ];

  function open(destination: string) {
    if (!report) return;
    c.setValue("reportId", report.id);
    c.setValue("mapKind", "report");
    c.go(destination);
  }

  return (
    <Frame
      id="230:2052"
      width={393}
      height={852}
      background="#fff"
      toolbar={{
        title: isPollution
          ? "Pollution report"
          : isAnimal
            ? "Wildlife report"
            : "Notification",
      }}
      bottomControls={
        <View style={{ paddingHorizontal: 24, marginBottom: -insets.bottom }}>
          <Pressable
            style={s.button}
            accessibilityRole="button"
            onPress={() => (hasLocation ? open("403:3026") : c.go("230:2075"))}
          >
            <Text style={[s.buttonText, { color: "#fff" }]}>
              {tr(hasLocation ? "View report on map" : "Open inbox")}
            </Text>
          </Pressable>
        </View>
      }
    >
      <FlowSection top={120} padding={24}>
        {notice ? (
          <>
            <Text style={s.heading}>{report?.title || tr(notice.title)}</Text>

            <Text style={styles.body}>
              {new Date(notice.created_at).toLocaleString(uiLocale())}
            </Text>

            <View
              style={[s.notice, !highRisk && { backgroundColor: "#EAF8FB" }]}
            >
              <Image
                accessible={false}
                source={require("../../../assets/figma/mobile/93212.svg")}
                style={s.icon}
              />
              <View style={s.flex}>
                <Text style={styles.title}>{tr(notice.title)}</Text>
                <Text style={styles.body}>{notificationBody(notice)}</Text>
              </View>
            </View>

            {evidence ? (
              <Photo path={evidence} />
            ) : (
              report && (
                <Text style={styles.body}>{tr("No photo evidence")}</Text>
              )
            )}

            {report && (
              <>
                <View style={styles.row}>
                  {fields
                    .filter((field) => !!field.value)
                    .map((field) => (
                      <View key={field.label} style={s.infoRow}>
                        <Text style={s.infoLabel}>{tr(field.label)}</Text>
                        <Text style={s.infoValue}>{field.value}</Text>
                      </View>
                    ))}

                  <View style={s.infoRow}>
                    <Text style={s.infoLabel}>{tr("Status")}</Text>
                    <StatusBadge status={report.status} />
                  </View>
                </View>

                {(highRisk || isAnimal) && (
                  <View style={isAnimal ? s.received : s.notice}>
                    <Image
                      accessible={false}
                      source={
                        isAnimal
                          ? require("../../../assets/figma/mobile/58ba4.svg")
                          : require("../../../assets/figma/mobile/897c5.svg")
                      }
                      style={s.icon}
                    />
                    <View style={s.flex}>
                      <Text style={styles.title}>
                        {tr(isAnimal ? "Protect wildlife" : "Stay safe")}
                      </Text>
                      <Text style={styles.body}>
                        {tr(
                          isAnimal
                            ? "Keep a safe distance and do not disturb wildlife."
                            : "Avoid danger. Follow verified updates.",
                        )}
                      </Text>
                    </View>
                  </View>
                )}

                <Action
                  id="264:1167"
                  secondary
                  label={tr("Track this report")}
                  onPress={() => open("1249:216")}
                />
              </>
            )}

            {!!notice.report_id && !report && (
              <Text style={styles.body}>
                {loading
                  ? tr("Loading report…")
                  : tr("The linked report is unavailable.")}
              </Text>
            )}
          </>
        ) : (
          <Text style={styles.body}>
            {loading
              ? tr("Loading notification…")
              : tr("Choose a message from your inbox to see its details.")}
          </Text>
        )}
      </FlowSection>
    </Frame>
  );
}

export function ReportReceipt() {
  const { c, data } = useLiveData();
  const id = c.values.submittedReport;

  const report = data.reports.find((row) => row.id === id);

  const photo =
    report?.report_evidence?.[0]?.storage_path || c.values.receiptPhoto;

  const status = report?.status ?? "submitted";
  const history = report?.report_status_history ?? [];

  const finished = status === "resolved" || status === "rejected";

  const reviewing =
    status === "reviewing" ||
    history.some((item) => item.status === "reviewing");

  const steps = [
    {
      label: "Submitted",
      description: report?.created_at
        ? new Date(report.created_at).toLocaleString(uiLocale())
        : tr("Report submitted"),
      done: true,
    },
    ...(!finished || reviewing
      ? [
          {
            label: "Under review",
            description: reviewing ? tr("Under review") : tr("Pending review"),
            done: reviewing,
          },
        ]
      : []),
    {
      label: finished ? statusLabel(status) : tr("Status updates"),
      description: finished ? "" : tr("We will notify you"),
      done: finished,
    },
  ];

  return (
    <DetailPage
      title={tr("Report submitted")}
      bottomControls={
        id ? (
          <View style={s.receiptActions}>
            <Action
              secondary
              id="250:434"
              label={tr("Create another report")}
              onPress={() => c.go("230:1093")}
            />

            <Action
              id="250:437"
              label={tr("Track this report")}
              onPress={() => {
                c.setValue("reportId", id);
                c.go("1249:216");
              }}
            />
          </View>
        ) : undefined
      }
    >
      {!id ? (
        <Action label={tr("My reports")} onPress={() => c.go("230:1379")} />
      ) : (
        <>
          {!!photo && (
            <View style={s.receiptPhoto}>
              <ReportEvidence path={photo} />

              <View style={s.successBadge}>
                <Text style={s.successText}>✓</Text>
              </View>
            </View>
          )}

          <Text style={s.receiptHeading}>
            {tr("Thank you for taking action!")}
          </Text>

          <View style={s.receiptInfo}>
            <View style={s.reportIdIcon}>
              <Image
                source={require("../../../assets/figma/mobile/474c6.svg")}
                style={{ width: 20, height: 20 }}
              />
            </View>
            <View style={s.flex}>
              <Text style={s.receiptId}>
                {tr("REPORT ID")} · {id.slice(0, 8).toUpperCase()}
              </Text>

              <Text style={s.receiptStatus}>
                {tr("Current status")}: {statusLabel(status)}
              </Text>
            </View>
          </View>

          <View style={s.timeline}>
            {steps.map((step, index) => (
              <View key={index} style={s.timelineRow}>
                <View style={s.timelineRail}>
                  {index < steps.length - 1 && <View style={s.timelineLine} />}

                  <View style={[s.timelineDot, step.done && s.timelineDone]}>
                    {step.done && <Text style={s.dotCheck}>✓</Text>}
                  </View>
                </View>

                <View style={s.flex}>
                  <Text style={s.timelineTitle}>{tr(step.label)}</Text>

                  {!!step.description && (
                    <Text style={s.timelineDescription}>
                      {step.description}
                    </Text>
                  )}
                </View>
              </View>
            ))}
          </View>
        </>
      )}
    </DetailPage>
  );
}

function ImpactPhoto({
  path,
  label,
  updated = false,
  emptyLabel,
}: {
  path?: string | null;
  label: string;
  updated?: boolean;
  emptyLabel: string;
}) {
  return (
    <View style={s.impactPhoto}>
      {path ? (
        <ReportEvidence path={path} />
      ) : (
        <Text style={s.impactEmptyPhoto}>{emptyLabel}</Text>
      )}
      <View style={[s.impactPhotoLabel, updated && s.impactPhotoLabelAfter]}>
        <Text style={s.impactPhotoLabelText}>{label}</Text>
      </View>
    </View>
  );
}

export function ResolvedImpact() {
  const { c, data, loading } = useLiveData();
  const vi = uiLocale().toLowerCase().startsWith("vi");
  const report = data.reports.find((row) => row.id === c.values.reportId);

  if (!report) {
    return (
      <DetailPage title={tr("Report impact")}>
        <Text style={styles.body}>
          {loading
            ? tr("Loading report…")
            : tr("Report unavailable.")}
        </Text>
        <Action label={tr("My reports")} onPress={() => c.go("230:1379")} />
      </DetailPage>
    );
  }

  if (report.status !== "resolved") {
    return (
      <DetailPage title={tr("Report impact")}>
        <View style={s.impactPending}>
          <StatusBadge status={report.status} />
          <Text style={s.impactBannerTitle}>
            {report.status === "rejected"
              ? (vi ? "Báo cáo đã bị từ chối" : "Report rejected")
              : (vi ? "Báo cáo chưa hoàn tất xử lý" : "Report not yet resolved")}
          </Text>
          <Text style={s.impactBannerBody}>
            {report.status === "rejected"
              ? (vi ? "Không có kết quả xử lý cho báo cáo này." : "No resolved outcome is available for this report.")
              : (vi ? "Kết quả sẽ xuất hiện khi báo cáo được xác nhận hoàn tất." : "The outcome will appear once the report has been resolved.")}
          </Text>
        </View>
        <Action
          label={tr("Track this report")}
          onPress={() => c.go("1249:216")}
        />
      </DetailPage>
    );
  }

  const animal = report.category === "animal";
  const before = report.report_evidence?.[0]?.storage_path;
  const followups = [...(report.report_followups ?? [])].sort((a, b) =>
    b.created_at.localeCompare(a.created_at),
  );
  const latestPhoto = followups.find((f) => !!f.evidence_path);
  const latestNote = followups.find((f) => !!f.note?.trim())?.note;
  const resolution = [...(report.report_status_history ?? [])]
    .filter((h) => h.status === "resolved")
    .sort((a, b) => b.created_at.localeCompare(a.created_at))[0];

  const resolvedDate = resolution?.created_at
    ? new Date(resolution.created_at).toLocaleDateString(uiLocale(), {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : vi ? "Chưa có thông tin" : "Not recorded";

  const waste = report.details?.waste
    ?.split("|")
    .filter(Boolean)
    .map((kind) => tr(kind))
    .join(", ");

  const fields = [
    {
      label: animal
        ? (vi ? "Loài sinh vật" : "Species")
        : waste ? tr("Waste type") : (vi ? "Báo cáo" : "Report"),
      value: animal ? tr(report.details?.species || report.title) : waste || report.title,
    },
    {
      label: vi ? "Kết quả xử lý" : "Review outcome",
      value: resolution?.note?.trim()
        ? reviewNote(resolution.note)
        : vi ? "Đã hoàn tất xử lý" : "Review completed",
    },
    {
      label: vi ? "Ngày hoàn tất" : "Resolved on",
      value: resolvedDate,
    },
  ];

  return (
    <DetailPage title={tr("Report impact")}>
      <View style={s.impactBanner}>
        <View style={s.impactCheckCircle}>
          <Text style={s.impactCheck}>✓</Text>
        </View>
        <View style={s.flex}>
          <Text style={s.impactBannerTitle}>
            {vi ? "Đã hoàn tất xử lý!" : "Report resolved!"}
          </Text>
          <Text style={s.impactBannerBody}>
            {vi
              ? "Báo cáo đã được xem xét và đóng."
              : "This report has been reviewed and closed."}
          </Text>
        </View>
      </View>

      <View style={s.impactPhotoPair}>
        <ImpactPhoto
          path={before}
          label={vi ? "Trước" : "Before"}
          emptyLabel={vi ? "Chưa có ảnh" : "No photo"}
        />
        <ImpactPhoto
          path={latestPhoto?.evidence_path}
          label={vi ? "Sau / cập nhật" : "After / update"}
          updated
          emptyLabel={vi ? "Chưa có ảnh cập nhật" : "No update photo"}
        />
      </View>

      <Text style={s.impactHeading}>
        {vi ? "Tóm tắt kết quả" : "Impact summary"}
      </Text>
      <View style={s.impactFields}>
        {fields.map((field) => (
          <View key={field.label} style={s.impactField}>
            <Text style={s.impactFieldLabel}>{field.label}</Text>
            <Text style={s.impactFieldValue}>{field.value}</Text>
          </View>
        ))}
        {!!latestNote && latestNote !== resolution?.note && (
          <View style={s.impactField}>
            <Text style={s.impactFieldLabel}>
              {vi ? "Ghi chú cập nhật" : "Follow-up note"}
            </Text>
            <Text style={s.impactFieldValue}>{latestNote}</Text>
          </View>
        )}
      </View>

      <View style={s.impactBanner}>
        <View style={s.impactCheckCircle}>
          <Text style={s.impactCheck}>✓</Text>
        </View>
        <View style={s.flex}>
          <Text style={s.impactBannerTitle}>
            {animal
              ? (vi ? "Cùng bảo vệ sinh vật biển" : "Protect marine wildlife")
              : (vi ? "Vì bờ biển sạch và khỏe mạnh" : "For a cleaner, healthier coast")}
          </Text>
          <Text style={s.impactBannerBody}>
            {vi ? "Cảm ơn bạn đã chung tay bảo vệ đại dương." : "Thanks for protecting marine life."}
          </Text>
        </View>
      </View>

      <Action
        id="1253:555"
        label={tr("Share impact")}
        onPress={() =>
          c.run(async () => {
            await shareText(
              [
                "BlueCitizen",
                tr(report.title),
                vi ? "Đã hoàn tất xử lý" : "Resolved",
                resolution?.created_at ? resolvedDate : "",
              ].filter(Boolean).join(" · "),
            );
          })
        }
      />
      <Pressable
        accessibilityRole="button"
        testID="1253:557"
        onPress={() => c.go("230:1093")}
        style={s.impactAnother}
      >
        <Text style={s.impactAnotherText}>{tr("Report another issue")}</Text>
      </Pressable>
    </DetailPage>
  );
}
const s = StyleSheet.create({
  impactPending: {
    backgroundColor: "#EAF8FB",
    borderRadius: 12,
    padding: 14,
    gap: 8,
  },
  impactBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "#E3F6EF",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    minHeight: 62,
  },
  impactCheckCircle: {
    width: 39,
    height: 39,
    borderRadius: 20,
    backgroundColor: "#CFF1E5",
    alignItems: "center",
    justifyContent: "center",
  },
  impactCheck: {
    fontFamily: "AfacadFlux_700Bold",
    color: "#199A7D",
    fontSize: 21,
  },
  impactBannerTitle: {
    fontFamily: "AfacadFlux_700Bold",
    fontSize: 16,
    lineHeight: 19,
    color: "#17323B",
  },
  impactBannerBody: {
    fontFamily: "AfacadFlux_400Regular",
    fontSize: 13,
    lineHeight: 17,
    color: "#526B70",
  },
  impactPhotoPair: {
    flexDirection: "row",
    gap: 10,
    marginTop: 3,
  },
  impactPhoto: {
    flex: 1,
    minWidth: 0,
    aspectRatio: 1,
    borderRadius: 9,
    overflow: "hidden",
    backgroundColor: "#EDF7F8",
    borderWidth: 1,
    borderColor: "#E3EBED",
    alignItems: "center",
    justifyContent: "center",
  },
  impactEmptyPhoto: {
    fontFamily: "AfacadFlux_400Regular",
    fontSize: 13,
    color: "#526B70",
    textAlign: "center",
    paddingHorizontal: 8,
    paddingBottom: 25,
  },
  impactPhotoLabel: {
    position: "absolute",
    bottom: 9,
    alignSelf: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    paddingHorizontal: 14,
    minHeight: 25,
    alignItems: "center",
    justifyContent: "center",
  },
  impactPhotoLabelAfter: { backgroundColor: "#CFF4FA" },
  impactPhotoLabelText: {
    fontFamily: "AfacadFlux_700Bold",
    fontSize: 12,
    color: "#17323B",
  },
  impactHeading: {
    fontFamily: "AfacadFlux_700Bold",
    fontSize: 22,
    lineHeight: 25,
    color: "#172C35",
  },
  impactFields: { gap: 8, marginBottom: 7 },
  impactField: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 48,
    paddingHorizontal: 12,
    paddingVertical: 9,
    backgroundColor: "#FFFFFF",
    borderColor: "#E0E7E8",
    borderWidth: 1,
    borderRadius: 12,
  },
  impactFieldLabel: {
    flex: 0.9,
    fontFamily: "AfacadFlux_400Regular",
    fontSize: 13,
    lineHeight: 17,
    color: "#60747A",
  },
  impactFieldValue: {
    flex: 1.1,
    fontFamily: "AfacadFlux_700Bold",
    fontSize: 15,
    lineHeight: 18,
    color: "#17323B",
  },
  impactAnother: {
    alignItems: "center",
    justifyContent: "center",
    minHeight: 34,
  },
  impactAnotherText: {
    fontFamily: "AfacadFlux_700Bold",
    fontSize: 16,
    color: "#239CAE",
    textAlign: "center",
  },
  heading: { ...styles.heading, fontSize: 24 },
  caption: { ...styles.body, fontFamily: "AfacadFlux_600SemiBold" },
  button: {
    minHeight: 46,
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: "#43c4d6",
    borderRadius: 23,
    alignItems: "center",
    justifyContent: "center",
  },
  secondary: { backgroundColor: "#ADE4EF" },
  buttonText: { ...styles.title, color: "#123e4a", textAlign: "center" },
  notice: {
    ...styles.row,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "#fff2ec",
    borderWidth: 0,
  },
  icon: { width: 24, height: 24 },
  flex: { flex: 1 },
  received: {
    ...styles.row,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#e8f8f2",
    gap: 10,
    borderWidth: 0,
  },
  reference: { ...styles.body, color: "#174954" },
  photoCard: { flexGrow: 1, flexShrink: 1, flexBasis: 135, gap: 4 },
  photo: {
    minHeight: 110,
    maxHeight: 220,
    width: "100%",
    aspectRatio: 1.7,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#edf5f6",
    borderRadius: 12,
    overflow: "hidden",
  },
  pair: { flexDirection: "row", flexWrap: "wrap", gap: 8 },

  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#E6EDF0",
  },

  infoLabel: {
    fontSize: 13,
    color: "#3F596B",
    fontFamily: "AfacadFlux_400Regular",
  },

  infoValue: {
    flex: 1,
    textAlign: "right",
    fontSize: 14,
    color: "#091727",
    fontFamily: "AfacadFlux_700Bold",
  },
  receiptPhoto: {
    width: "100%",
    aspectRatio: 1.95,
    borderRadius: 12,
    overflow: "hidden",
    borderWidth: 1.5,
    borderColor: "#43C4D6",
    backgroundColor: "#EAF8FB",
  },

  successBadge: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: "#43C4D6",
    borderWidth: 3,
    borderColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
  },

  successText: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "bold",
  },

  receiptHeading: {
    ...styles.heading,
    fontSize: 23,
    marginTop: 5,
  },

  receiptInfo: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#EAF8FB",
    borderRadius: 12,
    padding: 12,
    gap: 8,
  },

  receiptId: {
    fontFamily: "AfacadFlux_700Bold",
    fontSize: 15,
    lineHeight: 20,
    color: "#0186A8",
  },

  receiptStatus: {
    fontFamily: "AfacadFlux_400Regular",
    fontSize: 13,
    lineHeight: 18,
    color: "#3F596B",
    marginTop: 2,
  },

  shareLink: {
    color: "#0186A8",
    fontFamily: "AfacadFlux_600SemiBold",
    fontSize: 14,
  },

  timeline: {
    ...styles.row,
    padding: 10,
    gap: 2,
  },

  timelineRow: {
    flexDirection: "row",
    gap: 10,
    minHeight: 40,
  },
  timelineTitle: {
    ...styles.title,
    fontSize: 14,
    lineHeight: 18,
  },

  timelineDescription: {
    ...styles.body,
    fontSize: 15,
    lineHeight: 17,
  },
  timelineRail: {
    width: 22,
    alignItems: "center",
    position: "relative",
  },

  timelineLine: {
    position: "absolute",
    top: 15,
    bottom: -6,
    width: 1,
    backgroundColor: "#B9DEE5",
  },

  timelineDot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: "#D8E5EC",
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },

  timelineDone: {
    backgroundColor: "#0186A8",
    borderColor: "#0186A8",
  },

  dotCheck: {
    color: "#FFFFFF",
    fontSize: 12,
  },
  reportIdIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  receiptActions: {
    paddingHorizontal: 24,
    paddingTop: 6,
    paddingBottom: 4,
    gap: 10,
  },
});
