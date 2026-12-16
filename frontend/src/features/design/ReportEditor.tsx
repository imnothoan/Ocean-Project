import { useState } from "react";
import { Image } from "expo-image";
import {
  Keyboard,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { randomUUID } from "expo-crypto";
import { tr, uiLocale } from "../../i18n/messages";
import { api } from "../../lib/api";
import { openPhoto, storage } from "../../lib/storage";
import { updateOwnReport, type OceanReport } from "../../lib/services";
import { Frame } from "./components";
import { FlowSection, SmallButton, styles, useLiveData } from "./live";
import { ReportEvidence } from "./ReportEvidence";
import { pickPhoto, type Photo } from "./media";
import { result } from "./workflow";

const levels = ["Low", "Moderate", "High", "Critical"] as const;
const wasteTypes = [
  "Plastic",
  "Fishing gear",
  "Oil / chemical",
  "Glass",
  "Metal",
  "Mixed",
  "Other",
];

async function saveUpdate(report: OceanReport, note: string, photo?: Photo) {
  const bucket = storage.from("report-evidence");
  let path: string | null = null;
  if (photo) {
    const bytes = await openPhoto(photo.uri);
    if (!bytes.size || bytes.size > 10485760)
      throw new Error("Chọn ảnh nhỏ hơn 10 MB.");
    path =
      report.owner_id +
      "/" +
      report.id +
      "/" +
      randomUUID() +
      "." +
      photo.mime.split("/")[1];
    result(await bucket.upload(path, bytes, { contentType: photo.mime }));
  }
  const inserted = await api.post("/api/reports/" + report.id + "/followups", {
    note,
    evidence_path: path,
  });
  if (inserted.error && path) result(await bucket.remove([path]));
  result(inserted);
}

function Draft({ report, update }: { report: OceanReport; update: boolean }) {
  const { c, applyReportUpdate } = useLiveData();
  const [notes, setNotes] = useState(
    update ? "" : (report.details?.observation ?? report.title),
  );
  const [severity, setSeverity] = useState(report.details?.severity ?? "");
  const [waste, setWaste] = useState(() =>
    (report.details?.waste ?? "").split("|").filter(Boolean),
  );
  const [photo, setPhoto] = useState<Photo>();
  const [focused, setFocused] = useState(false);
  const [wasteOpen, setWasteOpen] = useState(false);
  const max = update ? 1000 : 300;
  const clean = notes.trim();
  const changed =
    notes !== (report.details?.observation ?? report.title) ||
    severity !== (report.details?.severity ?? "") ||
    waste.join("|") !== (report.details?.waste ?? "");

  const validNotes =
    clean.length >= 3 || (report.category === "animal" && clean.length === 0);

  const allowed =
    notes.length <= max &&
    (update
      ? Boolean(clean || photo)
      : report.status === "submitted" &&
        (changed || !!photo) &&
        (!changed || validNotes));
  const images = report.report_evidence ?? [];
  const editPaths = [
    ...new Set([
      ...images.map((item) => item.storage_path),
      ...(report.report_followups ?? []).flatMap((item) =>
        item.evidence_path ? [item.evidence_path] : [],
      ),
    ]),
  ];
  const latestUpdate = [...(report.report_followups ?? [])]
    .filter((item) => !!item.evidence_path)
    .sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
  const editable = report.status === "submitted";
  const vi = uiLocale().toLowerCase().startsWith("vi");
  const fieldLabel = tr(update ? "Write an update" : "Report notes");
  function choose() {
    Keyboard.dismiss();
    c.run(async () => {
      const selected = await pickPhoto(false);
      if (selected) setPhoto(selected);
    }, true);
  }
  function save() {
    if (!allowed) return;

    Keyboard.dismiss();

    c.run(async () => {
      if (update) {
        await saveUpdate(report, clean, photo);
        // Stay on screen 19 after a successful upload.
        setNotes("");
        setPhoto(undefined);
        c.refresh('reports');
        return;
      } else {
        if (!editable)
          throw new Error("Chỉ sửa được báo cáo trước khi xét duyệt.");

        if (changed) {
          const details = {
            ...report.details,
            observation: clean,
          };

          if (report.category !== "animal") {
            Object.assign(details, {
              severity,
              waste: waste.join("|"),
            });
          }

          const saved = result(
            await updateOwnReport(report.id, {
              title: report.category === "animal" ? report.title : clean,
              location: report.location,
              details,
            }),
          );
          if (!saved) throw new Error("Chưa nhận được báo cáo đã lưu.");
          const { title, location, details: savedDetails } = saved;
          applyReportUpdate(report, { title, location, details: savedDetails });
        }

        if (photo) {
          await saveUpdate(report, "", photo);
        }
      }

      if (!changed || photo) c.refresh('reports');
      c.go("1249:216");
    }, true);
  }
  return (
    <>
      <View style={s.intro}>
        <Text style={s.pageHeading}>
          {update
            ? tr("Add follow-up evidence")
            : vi ? "Chỉnh sửa báo cáo của bạn" : "Edit your report"}
        </Text>
        <Text style={s.subtitle}>
          {tr(update
            ? "Share new photos or updates to this report."
            : "Update details before verification.")}
        </Text>
      </View>
      {update ? (
        <View style={s.followupId}>
          <Text style={styles.body}>{tr("Report ID")}</Text>
          <Text selectable style={s.followupIdValue}>
            {report.id.slice(0, 8).toUpperCase()}
          </Text>
        </View>
      ) : (
        <View style={s.section}>
          <Text style={s.sectionLabel}>{tr("Report ID").toUpperCase()}</Text>
          <View style={s.editId}>
            <Text selectable style={s.followupIdValue}>
              {report.id.slice(0, 8).toUpperCase()}
            </Text>
          </View>
        </View>
      )}
      {update ? (
        <>
          <Text style={s.sectionLabel}>{vi ? "HÌNH ẢNH" : "PHOTOS"}</Text>
          <View style={s.compareRow}>
            <View style={s.compareColumn}>
              <Text style={s.compareLabel}>{tr("Original report")}</Text>
              <View style={s.comparePhoto}>
                {images.length > 0 ? (
                  <ReportEvidence path={images[0].storage_path} />
                ) : (
                  <Text style={s.addLabel}>—</Text>
                )}
              </View>
            </View>
            <Text style={s.arrow}>→</Text>
            <View style={s.compareColumn}>
              <Text style={s.compareLabel}>{tr("Photo update")}</Text>
              <Pressable
                testID="1253:456"
                accessibilityRole="button"
                accessibilityLabel={tr(photo ? "Change photo" : "Add photo")}
                style={s.comparePhoto}
                onPress={choose}
              >
                {photo ? (
                  <Image
                    source={{ uri: photo.uri }}
                    testID="update-preview"
                    contentFit="cover"
                    style={StyleSheet.absoluteFill}
                  />
                ) : latestUpdate?.evidence_path ? (
                  <ReportEvidence path={latestUpdate.evidence_path} />
                ) : (
                  <>
                    <Text style={s.addIcon}>+</Text>
                    <Text style={s.addLabel}>{tr("Add photo")}</Text>
                  </>
                )}
              </Pressable>
            </View>
          </View>
          <View style={s.editPhotos}>
            {[...new Set([
              ...(images[0] ? [images[0].storage_path] : []),
              ...(latestUpdate?.evidence_path ? [latestUpdate.evidence_path] : []),
            ])].map((path) => (
              <View key={path} style={s.thumbnail}>
                <ReportEvidence path={path} />
              </View>
            ))}
            {photo ? (
              <View style={s.thumbnail}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={tr("Change photo")}
                  style={StyleSheet.absoluteFill}
                  onPress={choose}
                >
                  <Image
                    source={{ uri: photo.uri }}
                    contentFit="cover"
                    style={StyleSheet.absoluteFill}
                  />
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={tr("Remove selected photo")}
                  onPress={() => setPhoto(undefined)}
                  style={s.removePhoto}
                >
                  <Text style={{ color: "#fff" }}>×</Text>
                </Pressable>
              </View>
            ) : (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={tr("Add photo")}
                style={[s.thumbnail, s.addPhoto]}
                onPress={choose}
              >
                <Text style={s.plus}>+</Text>
              </Pressable>
            )}
          </View>
        </>
      ) : report.category === "animal" ? (
        <View style={s.section}>
          <Text style={s.sectionLabel}>
            {vi ? "LOÀI SINH VẬT" : "SPECIES"}
          </Text>
          <View style={s.valueField}>
            <Text style={s.valueText}>{tr(report.title)}</Text>
          </View>
        </View>
      ) : (
        <>
          <View style={s.section}>
            <Text style={s.sectionLabel}>{tr("Severity").toUpperCase()}</Text>
            <View style={s.severityRow}>
              {levels.map((level, i) => (
                <Pressable
                  key={level}
                  testID={"1253:" + (361 + i * 2)}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: severity === level }}
                  aria-checked={severity === level}
                  onPress={() => setSeverity(level)}
                  style={[s.severityChoice, severity === level && s.chosen]}
                >
                  <Text style={[s.choiceLabel, severity === level && s.on]}>
                    {tr(level)}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
          <View style={s.section}>
            <Text style={s.sectionLabel}>{tr("Waste type").toUpperCase()}</Text>
            <Pressable
              testID="1253:370"
              accessibilityRole="button"
              accessibilityState={{ expanded: wasteOpen }}
              onPress={() => setWasteOpen((v) => !v)}
              style={s.valueField}
            >
              <Text style={[s.valueText, { flex: 1 }]}>
                {waste.length
                  ? waste.map((kind) => tr(kind)).join(", ")
                  : tr("Waste type")}
              </Text>
              <Text style={s.chevron}>{wasteOpen ? "⌄" : "›"}</Text>
            </Pressable>
            {wasteOpen && (
              <View style={s.wasteChoices}>
                {[
                  ...new Set([
                    ...wasteTypes,
                    ...(report.details?.waste ?? "").split("|").filter(Boolean),
                  ]),
                ].map((kind) => {
                  const selected = waste.includes(kind);
                  return (
                    <Pressable
                      key={kind}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: selected }}
                      aria-checked={selected}
                      style={[s.choice, selected && s.chosen]}
                      onPress={() =>
                        setWaste(
                          selected
                            ? waste.filter((item) => item !== kind)
                            : [...waste, kind],
                        )
                      }
                    >
                      <Text style={[s.choiceLabel, selected && s.on]}>
                        {tr(kind)}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            )}
          </View>
        </>
      )}
      <View style={s.section}>
        <View style={s.noteHeader}>
          <Text style={s.sectionLabel}>
            {update
              ? (vi ? "GHI CHÚ CẬP NHẬT" : "UPDATE NOTES")
              : fieldLabel.toUpperCase()}
          </Text>
          {focused && (
            <Pressable accessibilityRole="button" onPress={Keyboard.dismiss}>
              <Text style={s.link}>{tr("Done")}</Text>
            </Pressable>
          )}
        </View>
        <View style={[s.noteCard, focused && { borderColor: "#00738a" }]}>
          <TextInput
            testID={update ? "1253:459" : "1253:373"}
            accessibilityLabel={fieldLabel}
            multiline
            placeholder={update ? tr("Optional") : fieldLabel}
            placeholderTextColor="#73838A"
            value={notes}
            onChangeText={setNotes}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            maxLength={max}
            style={[s.notes, update && s.updateNotes]}
          />
          <Text style={s.counter}>{notes.length} / {max}</Text>
        </View>
      </View>
      {!update && (
        <View style={s.section}>
          <Text style={s.sectionLabel}>
            {vi ? "ẢNH ĐÍNH KÈM" : "ATTACHED PHOTOS"} ({editPaths.length + (photo ? 1 : 0)})
          </Text>

          <View style={s.editPhotos}>
            {editPaths.map((path) => (
              <View key={path} style={s.thumbnail}>
                <ReportEvidence path={path} />
              </View>
            ))}

            {photo && (
              <View style={s.thumbnail}>
                <Image
                  source={{ uri: photo.uri }}
                  contentFit="cover"
                  style={StyleSheet.absoluteFill}
                />

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={tr("Remove selected photo")}
                  style={s.removePhoto}
                  onPress={() => setPhoto(undefined)}
                >
                  <Text style={{ color: "#fff" }}>×</Text>
                </Pressable>
              </View>
            )}

            {!photo && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={tr("Add photo")}
                onPress={choose}
                style={[s.thumbnail, s.addPhoto]}
              >
                <Text style={s.plus}>+</Text>
              </Pressable>
            )}
          </View>
        </View>
      )}
      {!allowed && (update || changed) && (
        <Text accessibilityLiveRegion="polite" style={styles.body}>
          {tr(update
            ? "Add a photo or write a note."
            : "Use 3–300 characters for your notes.")}
        </Text>
      )}
      <Pressable
        accessibilityRole="button"
        testID={update ? "1253:460" : "1253:384"}
        disabled={!allowed}
        accessibilityState={{ disabled: !allowed }}
        onPress={save}
        style={update ? s.updateLinkButton : [s.save, !allowed && s.disabled]}
      >
        <Text style={update
          ? [s.updateLinkText, !allowed && s.updateLinkDisabled]
          : s.saveText}
        >
          {update ? (vi ? "Cập nhật báo cáo" : "Update report") : tr("Save changes")}
        </Text>
      </Pressable>
      {update && (
        <Pressable
          testID="followup-impact"
          accessibilityRole="button"
          onPress={() => {
            Keyboard.dismiss();
            if (notes.trim() || photo) {
              c.run(async () => {
                throw new Error(
                  vi
                    ? "Vui lòng cập nhật báo cáo để lưu thay đổi trước khi xem kết quả."
                    : "Save your update before viewing the report impact.",
                );
              }, true);
              return;
            }
            c.setValue("reportId", report.id);
            c.go("1253:517");
          }}
          style={s.impactButton}
        >
          <Text style={s.impactText}>
            {vi ? "Xem kết quả xử lý" : "Report impact"}
          </Text>
        </Pressable>
      )}
    </>
  );
}

export function ReportEditor({ update = false }: { update?: boolean }) {
  const { c, data, loading } = useLiveData();
  const report = data.reports.find(
    (row) => row.owner_id === c.user?.id && row.id === c.values.reportId,
  );
  return (
    <Frame
      toolbar={{
        title: update ? "Follow-up" : "Edit Report",
        backId: update ? "1253:465" : "1253:389",
      }}
      id={update ? "1253:427" : "1253:343"}
      width={393}
      height={852}
      background="#fff"
    >
      <FlowSection top={128} padding={24}>
        {report && (update || report.status === "submitted") ? (
          <Draft key={report.id} report={report} update={update} />
        ) : (
          <>
            <Text style={styles.body}>
              {tr(
                loading
                  ? "Loading report…"
                  : report
                    ? "You can edit your report until a reviewer starts checking it."
                    : "Report unavailable.",
              )}
            </Text>
            <SmallButton
              label={tr("My reports")}
              onPress={() => c.go("230:1379")}
            />
          </>
        )}
      </FlowSection>
    </Frame>
  );
}
const s = StyleSheet.create({
  intro: { gap: 2, marginBottom: 6 },
  pageHeading: {
    fontFamily: "AfacadFlux_700Bold",
    fontSize: 23,
    lineHeight: 27,
    color: "#14242C",
  },
  subtitle: {
    fontFamily: "AfacadFlux_400Regular",
    fontSize: 14,
    lineHeight: 18,
    color: "#53686F",
  },
  section: { gap: 6, marginTop: 5 },
  sectionLabel: {
    fontFamily: "AfacadFlux_600SemiBold",
    fontSize: 13,
    lineHeight: 16,
    color: "#344B55",
  },
  editId: {
    backgroundColor: "#EAF8FB",
    borderRadius: 9,
    minHeight: 46,
    paddingHorizontal: 14,
    justifyContent: "center",
  },
  valueField: {
    borderWidth: 1,
    borderColor: "#DFE5E7",
    borderRadius: 9,
    minHeight: 44,
    paddingHorizontal: 12,
    paddingVertical: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 6,
  },
  valueText: {
    fontFamily: "AfacadFlux_600SemiBold",
    color: "#263F4B",
    fontSize: 15,
  },
  chevron: { color: "#0186A8", fontSize: 25, lineHeight: 26 },
  severityRow: { flexDirection: "row", gap: 5 },
  severityChoice: {
    flex: 1,
    minWidth: 0,
    minHeight: 37,
    borderWidth: 1,
    borderColor: "#E1E7E8",
    borderRadius: 20,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 3,
    paddingVertical: 5,
  },
  choiceLabel: {
    fontFamily: "AfacadFlux_600SemiBold",
    fontSize: 13,
    color: "#345566",
    textAlign: "center",
  },
  wasteChoices: { flexDirection: "row", flexWrap: "wrap", gap: 7 },
  noteHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  followupId: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: "#DFE5E7",
    borderRadius: 12,
    paddingHorizontal: 14,
    minHeight: 48,
    marginVertical: 6,
  },
  followupIdValue: {
    fontFamily: "AfacadFlux_700Bold",
    fontSize: 15,
    color: "#173D4B",
  },
  compareRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  compareColumn: {
    flex: 1,
    minWidth: 0,
    gap: 6,
  },
  compareLabel: {
    fontFamily: "AfacadFlux_600SemiBold",
    fontSize: 13,
    color: "#173D4B",
  },
  comparePhoto: {
    width: "100%",
    aspectRatio: 1.15,
    borderRadius: 10,
    backgroundColor: "#EFF8FA",
    borderWidth: 1,
    borderColor: "#DCE8EB",
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  arrow: {
    fontSize: 24,
    color: "#174954",
    marginTop: 20,
  },
  addIcon: { fontSize: 34, color: "#0186A8" },
  addLabel: {
    fontFamily: "AfacadFlux_600SemiBold",
    fontSize: 13,
    color: "#0186A8",
    textAlign: "center",
  },
  updateLinkButton: {
    minHeight: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  updateLinkText: {
    color: "#239CAE",
    fontFamily: "AfacadFlux_700Bold",
    fontSize: 16,
  },
  updateLinkDisabled: { color: "#8FB2B8" },
  impactButton: {
    backgroundColor: "#40BBCB",
    minHeight: 46,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  impactText: {
    fontFamily: "AfacadFlux_700Bold",
    fontSize: 16,
    color: "#FFFFFF",
  },
  editPhotos: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },

  thumbnail: {
    width: 76,
    height: 74,
    borderRadius: 9,
    overflow: "hidden",
    backgroundColor: "#EAF8FB",
    alignItems: "center",
    justifyContent: "center",
  },

  addPhoto: {
    borderWidth: 1,
    borderColor: "#D4E5E9",
  },

  plus: {
    fontSize: 28,
    color: "#0186A8",
  },

  removePhoto: {
    position: "absolute",
    top: 4,
    right: 4,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: "#00000088",
    alignItems: "center",
    justifyContent: "center",
  },
  choice: {
    backgroundColor: "#eaf4f7",
    borderRadius: 22,
    paddingHorizontal: 15,
    paddingVertical: 8,
    minHeight: 36,
    justifyContent: "center",
    maxWidth: "100%",
  },
  chosen: { backgroundColor: "#40BBCB", borderColor: "#40BBCB" },
  on: { color: "#fff" },
  link: {
    fontFamily: "AfacadFlux_700Bold",
    fontSize: 17,
    color: "#006981",
    textAlign: "center",
  },
  noteCard: {
    borderWidth: 1,
    borderColor: "#DFE5E7",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingTop: 8,
    paddingBottom: 7,
    backgroundColor: "#FFFFFF",
  },
  notes: {
    color: "#143341",
    minHeight: 84,
    padding: 0,
    textAlignVertical: "top",
    fontFamily: "AfacadFlux_400Regular",
    fontSize: 15,
    lineHeight: 20,
  },
  updateNotes: { minHeight: 65 },
  counter: {
    fontFamily: "AfacadFlux_400Regular",
    fontSize: 12,
    color: "#71838A",
    alignSelf: "flex-end",
  },
  save: {
    marginTop: 4,
    minHeight: 46,
    borderRadius: 24,
    padding: 10,
    backgroundColor: "#40BBCB",
    alignItems: "center",
    justifyContent: "center",
  },
  disabled: { backgroundColor: "#8DCBD3" },
  saveText: {
    fontFamily: "AfacadFlux_700Bold",
    fontSize: 16,
    color: "#FFFFFF",
  },
});
