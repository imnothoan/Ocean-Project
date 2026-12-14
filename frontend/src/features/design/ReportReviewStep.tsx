import { ReportObservationTime } from "./ReportObservationTime";
import { useRef, useState, type ComponentRef, type ReactNode } from "react";
import { Image } from "expo-image";
import {
  Keyboard,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { DetailPage } from "./DetailPage";
import { styles, useLiveData } from "./live";
import type { Photo } from "./media";
import { tr, uiLocale } from "../../i18n/messages";

const wasteTypes = [
  ["Plastic", "242:4882"],
  ["Fishing gear", "242:4891"],
  ["Oil / chemical", "242:4894"],
  ["Glass", "242:4897"],
  ["Metal", "242:4900"],
  ["Mixed", "242:4903"],
  ["Other", "242:4906"],
];

// Reference illustrations, separate from the user's report evidence.
const wasteIllustrations: Record<string, number> = {
  Plastic: require("../../../assets/waste/plastic.jpg"),
  "Fishing gear": require("../../../assets/waste/fishing-gear.jpg"),
  "Oil / chemical": require("../../../assets/waste/oil-chemical.jpg"),
  Glass: require("../../../assets/waste/glass.jpg"),
  Metal: require("../../../assets/waste/metal.jpg"),
  Mixed: require("../../../assets/waste/mixed.jpg"),
  Other: require("../../../assets/waste/other.jpg"),
};

function Step({
  animal,
  review = false,
  stepNumber = 4,
  heading,
  children,
  bottomControls,
}: {
  animal?: boolean;
  review?: boolean;
  stepNumber?: number;
  heading: string;
  children: ReactNode;
  bottomControls?: ReactNode;
}) {
  const total = animal ? 4 : 6;
  const step = review ? total : stepNumber;
  return (
    <DetailPage
      title={
        review
          ? animal
            ? tr("Review sighting")
            : tr("Review report")
          : tr("Report pollution")
      }
      bottomControls={bottomControls}
    >
      <View style={s.meta}>
        <Text style={s.caption}>
          {tr("STEP {step} / {total}", { step, total })}
        </Text>
        <Text style={s.caption}>
          {animal ? tr("RARE SPECIES") : tr("POLLUTION")}
        </Text>
      </View>
      <View style={s.track}>
        <View style={[s.fill, { width: `${(step / total) * 100}%` }]} />
      </View>
      <Text style={s.heading}>{heading}</Text>
      {children}
    </DetailPage>
  );
}
function Submit({ node, title }: { node: string; title: string }) {
  const { c } = useLiveData();
  return (
    <Pressable
      testID={node}
      accessibilityRole="button"
      onPress={c.binding.actions[node]}
      style={s.continue}
    >
      <Text style={s.continueText}>{title}</Text>
    </Pressable>
  );
}
export function ReportWasteStep() {
  const { c } = useLiveData();

  const selected = (c.values.waste || "").split("|").filter(Boolean);
  function toggleWaste(label: string) {
    let next: string[];

    if (selected.includes(label)) {
      // Bỏ chọn loại rác
      next = selected.filter((item) => item !== label);
    } else if (label === "Mixed") {
      // Hỗn hợp không chọn cùng loại rác khác
      next = ["Mixed"];
    } else {
      // Chọn loại rác cụ thể thì bỏ Hỗn hợp
      next = [...selected.filter((item) => item !== "Mixed"), label];
    }

    c.setValue("waste", next.join("|"));
  }
  const current = selected[selected.length - 1];
  const vi = uiLocale().startsWith("vi");

  const descriptions: Record<string, string> = {
    Plastic: vi
      ? "Chai nhựa, túi nilon, bao bì và hộp nhựa."
      : "Bottles, bags, packaging and containers.",

    "Fishing gear": vi
      ? "Lưới đánh cá, dây câu và ngư cụ bị bỏ lại."
      : "Discarded fishing nets, lines and gear.",

    "Oil / chemical": vi
      ? "Dầu tràn và các chất hóa học."
      : "Oil spills and chemical waste.",

    Glass: vi
      ? "Chai lọ, mảnh kính và thủy tinh."
      : "Glass bottles, jars and broken glass.",

    Metal: vi
      ? "Lon kim loại, sắt và các vật dụng bằng kim loại."
      : "Metal cans, scrap and other metal objects.",

    Mixed: vi
      ? "Nhiều loại rác thải xuất hiện cùng nhau."
      : "A mixture of different waste types.",

    Other: vi ? "Các loại chất thải khác." : "Other types of waste.",
  };

  return (
    <Step
      heading={tr("What type of waste?")}
      bottomControls={
        <View style={s.bottomAction}>
          <Pressable
            testID="242:4927"
            accessibilityRole="button"
            accessibilityState={{
              disabled: selected.length === 0,
            }}
            disabled={selected.length === 0}
            onPress={c.binding.actions["242:4927"]}
            style={[
              s.continue,
              selected.length === 0 && {
                backgroundColor: "#A5BCC5",
              },
            ]}
          >
            <Text style={s.continueText}>{tr("Continue")}</Text>
          </Pressable>
        </View>
      }
    >
      <Text style={styles.body}>
        {tr("Select one or more visible pollution types.")}
      </Text>

      <View style={s.wasteGrid}>
        {[wasteTypes.slice(0, 3), wasteTypes.slice(3)].map((row, i) => (
          <View key={i} style={s.wasteChipRow}>
            {row.map(([label, node]) => {
              const checked = selected.includes(label);
              return (
                <Pressable
                  key={node}
                  testID={node}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked }}
                  onPress={() => toggleWaste(label)}
                  style={[
                    s.wasteChip,
                    i === 0 && label === "Oil / chemical" && { flex: 1.6 },
                    checked && s.wasteSelected,
                  ]}
                >
                  <Text
                    numberOfLines={1}
                    style={[s.wasteChipText, checked && s.wasteSelectedText]}
                  >
                    {tr(label)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>

      {!!current && (
        <Pressable
          accessibilityRole="button"
          onPress={c.binding.actions["242:4927"]}
          style={s.wastePreview}
        >
          <Image
            key={current}
            source={wasteIllustrations[current] || wasteIllustrations.Other}
            accessibilityLabel={
              vi
                ? "Ảnh minh họa: " + tr(current)
                : "Illustration: " + tr(current)
            }
            contentFit="cover"
            style={s.wasteImage}
          />

          <View style={s.copy}>
            <Text style={styles.title}>
              {current === "Plastic" ? tr("Plastic pollution") : tr(current)}
            </Text>
            <Text style={s.wasteDescription}>{descriptions[current]}</Text>
          </View>

          <Image
            source={require("../../../assets/figma/mobile/23a5d.svg")}
            style={s.chevron}
          />
        </Pressable>
      )}

      <View style={s.note}>
        <View style={s.wasteBadge}>
          <Image
            source={require("../../../assets/figma/mobile/93212.svg")}
            style={s.icon}
          />
        </View>
        <View style={s.copy}>
          <Text style={styles.title}>{tr("Help the reviewer")}</Text>
          <Text style={s.wasteDescription}>
            {tr("Describe other visible waste in the next step.")}
          </Text>
        </View>
      </View>
    </Step>
  );
}

export function ReportDetailsStep() {
  const { c } = useLiveData();
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const [editing, setEditing] = useState(false);
  const notes = c.values.observation || "";

  function done() {
    input.current?.blur();
    Keyboard.dismiss();
  }

  return (
    <Step
      stepNumber={5}
      heading={tr("Add more details")}
      bottomControls={
        <View style={s.bottomAction}>
          <Submit node="242:4988" title={tr("Review report")} />
        </View>
      }
    >
      <Text style={s.detailDescription}>
        {tr("Your description makes the report actionable.")}
      </Text>

      <View style={s.detailGroup}>
        <View style={s.meta}>
          <Text style={s.detailLabel}>{tr("WHAT DID YOU OBSERVE?")}</Text>

          {editing && (
            <Pressable
              testID="report-finish-notes"
              accessibilityLabel={tr("Done editing observation")}
              accessibilityRole="button"
              onPress={done}
            >
              <Text style={s.link}>{tr("Done")}</Text>
            </Pressable>
          )}
        </View>

        <View style={s.notesContainer}>
          <TextInput
            testID="242:4968"
            ref={input}
            value={notes}
            onChangeText={(v) => c.setValue("observation", v)}
            multiline
            maxLength={300}
            onFocus={() => setEditing(true)}
            onBlur={() => setEditing(false)}
            placeholder={tr("What did you see along the shoreline?")}
            placeholderTextColor="#637985"
            style={s.detailNotes}
          />

          <Text style={s.detailCounter}>{notes.length} / 300</Text>
        </View>
      </View>

      <View style={s.detailGroup}>
        <Text style={s.detailLabel}>{tr("ESTIMATED AMOUNT")}</Text>

        <TextInput
          testID="242:4973"
          placeholder={tr("Optional")}
          placeholderTextColor="#637985"
          value={c.values.reportAmount || ""}
          onChangeText={(v) => c.setValue("reportAmount", v)}
          returnKeyType="done"
          style={s.detailInput}
        />
      </View>

      <View style={s.detailGroup}>
        <Text style={s.detailLabel}>{tr("WHEN DID YOU NOTICE IT?")}</Text>

        <ReportObservationTime />
      </View>

      <View style={s.detailPrivacy}>
        <View style={s.detailBadge}>
          <Image
            source={require("../../../assets/figma/mobile/dc501.svg")}
            style={s.detailIcon}
          />
        </View>

        <View style={s.copy}>
          <Text style={styles.title}>{tr("Privacy reminder")}</Text>

          <Text style={s.detailDescription}>
            {tr("Avoid names, phone numbers, or faces.")}
          </Text>
        </View>
      </View>
    </Step>
  );
}
export function ReportReviewStep({ animal = false }: { animal?: boolean }) {
  const { c } = useLiveData();
  const v = c.values;
  const photos: Photo[] = v.reportPhotos ? JSON.parse(v.reportPhotos) : [];
  const locationStep = animal ? "230:2121" : "230:1237";
  const rows = animal
    ? [
        ["Species", v.species && tr(v.species), "230:2029"],
        [
          "Location",
          v.reportLocationName?.trim() || v.reportLocation,
          locationStep,
        ],
        [
          "Observed",
          v.observedOn
            ? [v.observedOn, v.observedTime].filter(Boolean).join(" · ")
            : v.observedAt,
          locationStep,
        ],
        ["Behavior / notes", v.observation, locationStep],
      ]
    : [
        [
          "Waste",
          (v.waste || "")
            .split("|")
            .filter(Boolean)
            .map((item) => tr(item))
            .join(", "),
          "230:1285",
        ],
        ["Severity", v.severity && tr(v.severity), "230:1261"],
        [
          "Location",
          v.reportLocationName?.trim() || v.reportLocation,
          locationStep,
        ],
        ["Observation", v.observation, "230:1333"],
        ["Estimated amount", v.reportAmount, "230:1333"],
        [
          "Observed",
          v.observedOn
            ? [v.observedOn, v.observedTime].filter(Boolean).join(" · ")
            : v.observedAt,
          "230:1333",
        ],
      ];
  return (
    <Step
      animal={animal}
      review
      heading={
        animal ? tr("Review your sighting") : tr("Check before you submit")
      }
      bottomControls={
        <View style={s.bottomAction}>
          <Submit
            node={animal ? "255:944" : "1253:3038"}
            title={tr(
              animal ? "Submit sighting report" : "Submit pollution report",
            )}
          />
        </View>
      }
    >
      <Text style={styles.body}>
        {tr("Review all information for accuracy.")}
      </Text>

      {animal ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={tr("Edit photos")}
          onPress={() => c.go(animal ? "230:1356" : "230:1213")}
          style={s.evidenceCard}
        >
          {photos.length > 0 && (
            <Image
              source={{ uri: photos[0].uri }}
              style={s.evidencePhoto}
              contentFit="cover"
            />
          )}

          <View style={s.copy}>
            <Text style={styles.title}>
              {tr(animal ? "Species evidence" : "Report evidence")}
            </Text>

            <Text style={styles.body}>
              {tr("{length} {value} attached", {
                length: photos.length,
                value: photos.length === 1 ? tr("photo") : tr("photos"),
              })}
            </Text>
          </View>

          <Image
            source={require("../../../assets/figma/mobile/23a5d.svg")}
            style={s.chevron}
          />
        </Pressable>
      ) : (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={tr("Edit photos")}
          onPress={() => c.go("230:1213")}
          style={s.pollutionEvidence}
        >
          <View style={s.pollutionPhotos}>
            {photos.slice(0, 2).map((photo, index) => (
              <Image
                key={index}
                source={{ uri: photo.uri }}
                contentFit="cover"
                style={s.pollutionPhoto}
              />
            ))}

            <View style={s.addEvidence}>
              <Text style={s.addEvidenceText}>+</Text>
            </View>
          </View>

          <Text style={s.photoCount}>
            {tr("{length} {value} attached", {
              length: photos.length,
              value: photos.length === 1 ? tr("photo") : tr("photos"),
            })}
          </Text>
        </Pressable>
      )}
      <View style={s.details}>
        {rows.map(([label, value, frame]) => {
          if (
            !value &&
            (label === "Behavior / notes" ||
              label === "Estimated amount" ||
              label === "Observed")
          )
            return null;
          return (
            <Pressable
              key={label}
              accessibilityRole="button"
              accessibilityLabel={tr("Edit {label}, {value}", {
                label: tr(label),
                value: value || tr("Add details"),
              })}
              onPress={() => c.go(frame!)}
              style={[s.line, !animal && s.pollutionLine]}
            >
              <Text style={[s.rowLabel, !animal && s.pollutionLabel]}>
                {tr(label)}
              </Text>

              <Text style={[s.rowValue, !animal && s.pollutionValue]}>
                {value || tr("Add details")}
              </Text>
              <Image
                source={require("../../../assets/figma/mobile/23a5d.svg")}
                style={s.chevron}
              />
            </Pressable>
          );
        })}
        {animal && (
          <View style={[s.line, { borderBottomWidth: 0 }]}>
            <Text style={s.rowLabel}>{tr("Visibility")}</Text>

            <Text style={s.rowValue}>
              {v.shareMapPin === "yes"
                ? tr("Approximate area")
                : tr("Exact location private")}
            </Text>
          </View>
        )}
      </View>
      <View style={[s.note, animal ? s.greenNote : s.pollutionNotice]}>
        <View style={[s.iconBadge, animal ? s.greenBadge : s.pollutionBadge]}>
          <Image
            source={
              animal
                ? require("../../../assets/figma/mobile/c4ee8.svg")
                : require("../../../assets/figma/mobile/dc501.svg")
            }
            style={s.icon}
          />
        </View>
        <View style={s.copy}>
          <Text style={styles.title}>
            {animal ? tr("Conservation notice") : tr("Ready to submit")}
          </Text>
          <Text style={animal ? styles.body : s.reviewNoticeText}>
            {animal
              ? v.shareMapPin === "yes"
                ? tr(
                    "After review, the shared map can show an approximate pin. Your original photos stay private.",
                  )
                : tr(
                    "A reviewer can check your report. Your photos and exact location stay private.",
                  )
              : uiLocale().startsWith("vi")
                ? "Người phụ trách sẽ kiểm tra báo cáo của bạn."
                : "A moderator will verify your submission."}
          </Text>
        </View>
      </View>
    </Step>
  );
}
const s = StyleSheet.create({
  field: {
    ...styles.body,
    borderColor: "#b8ccd3",
    borderWidth: 1,
    borderRadius: 12,
    minHeight: 46,
    paddingHorizontal: 12,
    paddingVertical: 9,
    color: "#152d3b",
    fontSize: 16,
  },
  multiline: { minHeight: 118, textAlignVertical: "top" },
  counter: { ...styles.body, textAlign: "right" },
  meta: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 7,
  },
  caption: {
    color: "#3f596b",
    fontFamily: "AfacadFlux_600SemiBold",
    fontSize: 14,
  },
  track: { height: 5, borderRadius: 3, backgroundColor: "#e6f3f8" },
  fill: { height: 5, borderRadius: 3, backgroundColor: "#43c4d6" },
  heading: { ...styles.heading, marginTop: 5, fontSize: 24 },
  chips: { flexDirection: "row", gap: 8, flexWrap: "wrap", marginVertical: 6 },
  chip: {
    minHeight: 44,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#bed2da",
    borderRadius: 23,
    paddingHorizontal: 16,
    paddingVertical: 7,
    backgroundColor: "#fff",
  },
  chosen: { backgroundColor: "#087b96", borderColor: "#087b96" },
  chipText: { ...styles.title, fontSize: 16, color: "#314e60" },
  chosenText: { color: "#fff" },
  note: {
    ...styles.row,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "#eaf8fb",
    borderWidth: 0,
  },
  copy: { flex: 1, gap: 2 },
  icon: { width: 23, height: 23 },
  chevron: { width: 16, height: 16 },
  continue: {
    marginVertical: 2,
    minHeight: 47,
    borderRadius: 24,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#43c4d6",
    padding: 10,
  },
  continueText: { ...styles.title, color: "#FFFFFF", textAlign: "center" },
  thumbs: { flexDirection: "row", gap: 6, flexWrap: "wrap" },
  thumb: { width: "30%", aspectRatio: 1.2, borderRadius: 8 },
  edit: { minHeight: 44, justifyContent: "center", paddingHorizontal: 5 },
  link: { ...styles.title, color: "#07677d" },
  details: {
    borderColor: "#d8e5ec",
    borderWidth: 1,
    borderRadius: 13,
    paddingHorizontal: 14,
  },

  iconBadge: {
    width: 43,
    height: 43,
    borderRadius: 22,
    backgroundColor: "#CFF4FA",
    alignItems: "center",
    justifyContent: "center",
  },
  evidenceCard: {
    ...styles.row,
    flexDirection: "row",
    alignItems: "center",
    padding: 10,
    gap: 10,
    minHeight: 105,
    borderRadius: 13,
  },

  evidencePhoto: {
    width: 100,
    aspectRatio: 1.15,
    borderRadius: 10,
  },

  line: {
    minHeight: 49,
    paddingVertical: 9,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#E5ECEF",
  },

  rowLabel: {
    ...styles.body,
    flex: 0.8,
    fontSize: 13,
  },

  rowValue: {
    ...styles.title,
    flex: 1.2,
    fontSize: 14,
    textAlign: "right",
  },

  greenBadge: {
    backgroundColor: "#D5F3E9",
  },

  greenNote: {
    backgroundColor: "#E4F6EF",
  },
  wasteGrid: {
    gap: 8,
    marginVertical: 6,
  },

  wasteChipRow: {
    flexDirection: "row",
    gap: 8,
  },

  wasteChip: {
    flex: 1,
    minWidth: 0,
    minHeight: 34,
    paddingHorizontal: 5,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: "#D8E5EC",
    borderRadius: 20,
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
  },

  wasteSelected: {
    backgroundColor: "#43C4D6",
    borderColor: "#43C4D6",
  },

  wasteSelectedText: {
    color: "#FFFFFF",
  },

  wasteChipText: {
    fontFamily: "AfacadFlux_600SemiBold",
    fontSize: 13,
    color: "#314E60",
  },

  wastePreview: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 10,
    minHeight: 120,
    borderWidth: 1,
    borderColor: "#E0E7E9",
    borderRadius: 12,
    backgroundColor: "#FFFFFF",
    marginVertical: 8,
  },

  wasteImage: {
    width: 108,
    height: 96,
    borderRadius: 10,
  },

  wasteDescription: {
    fontFamily: "AfacadFlux_400Regular",
    fontSize: 13,
    lineHeight: 17,
    color: "#3F596B",
  },

  wasteBadge: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#CFF4FA",
    justifyContent: "center",
    alignItems: "center",
  },
  bottomAction: {
    paddingHorizontal: 24,
    paddingTop: 0,
    paddingBottom: 0,
  },
  detailDescription: {
    fontFamily: "AfacadFlux_400Regular",
    fontSize: 13,
    lineHeight: 17,
    color: "#3F596B",
  },

  detailGroup: {
    gap: 7,
    marginTop: 10,
  },

  detailLabel: {
    fontFamily: "AfacadFlux_600SemiBold",
    fontSize: 12,
    color: "#3F596B",
  },

  notesContainer: {
    position: "relative",
  },

  detailNotes: {
    height: 138,
    borderWidth: 1,
    borderColor: "#DFE7EA",
    borderRadius: 12,
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 12,
    paddingTop: 12,
    paddingBottom: 28,
    textAlignVertical: "top",
    fontFamily: "AfacadFlux_400Regular",
    fontSize: 14,
    lineHeight: 19,
    color: "#172B36",
  },

  detailCounter: {
    position: "absolute",
    right: 12,
    bottom: 8,
    fontFamily: "AfacadFlux_400Regular",
    fontSize: 11,
    color: "#758993",
  },

  detailInput: {
    height: 45,
    borderWidth: 1,
    borderColor: "#DFE7EA",
    borderRadius: 10,
    paddingHorizontal: 12,
    backgroundColor: "#FFFFFF",
    fontFamily: "AfacadFlux_400Regular",
    fontSize: 14,
    color: "#172B36",
  },

  detailPrivacy: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 70,
    marginTop: 12,
    padding: 12,
    borderRadius: 12,
    backgroundColor: "#E8F7FA",
  },

  detailBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#CFF4FA",
    justifyContent: "center",
    alignItems: "center",
  },

  detailIcon: {
    width: 22,
    height: 22,
  },
  pollutionLine: {
    minHeight: 40,
    paddingVertical: 6,
  },
  pollutionEvidence: {
    backgroundColor: "#E8F7FA",
    borderRadius: 12,
    padding: 10,
    gap: 6,
  },
  pollutionPhotos: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  pollutionPhoto: {
    flex: 1,
    minWidth: 0,
    height: 68,
    borderRadius: 8,
  },
  addEvidence: {
    width: 46,
    flexShrink: 0,
    height: 68,
    borderRadius: 8,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#DCE7EB",
    alignItems: "center",
    justifyContent: "center",
  },
  addEvidenceText: {
    fontFamily: "AfacadFlux_600SemiBold",
    fontSize: 24,
    color: "#078CA4",
  },
  photoCount: {
    fontFamily: "AfacadFlux_600SemiBold",
    fontSize: 13,
    color: "#152D3B",
    textAlign: "center",
  },
  pollutionNotice: {
    padding: 10,
    minHeight: 66,
  },
  pollutionBadge: {
    width: 36,
    height: 36,
    borderRadius: 18,
  },
  reviewNoticeText: {
    fontFamily: "AfacadFlux_400Regular",
    fontSize: 12,
    lineHeight: 16,
    color: "#3F596B",
  },
  pollutionLabel: {
    fontSize: 12,
  },
  pollutionValue: {
    fontSize: 13,
  },
});
