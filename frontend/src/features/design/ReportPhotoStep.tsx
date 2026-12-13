import { tr, uiLocale } from "../../i18n/messages";
import { useState } from "react";
import { Image } from "expo-image";
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { maxReportPhotos } from "../reports/reportValidation";
import { Frame } from "./components";
import { FlowSection, styles, useLiveData } from "./live";
import { pickPhoto, type Photo } from "./media";

const pollution = {
  frame: "230:1213",
  title: "Report Pollution",
  heading: "Add photo evidence",
  description: "Clear photos help reviewers assess the issue.",
  category: "Pollution",
  steps: 6,
  camera: require("../../../assets/figma/mobile/507ae.svg"),
  gallery: require("../../../assets/figma/mobile/81b42.svg"),
  add: require("../../../assets/figma/mobile/1412c.svg"),
  safety: require("../../../assets/figma/mobile/8d3ba.svg"),
  warning: "Safety first",
  advice: "Avoid hazardous waste and restricted areas.",
  cameraId: "242:4619",
  galleryId: "242:4625",
  nextId: "242:4668",
  next: "230:1237",
  nextLabel: "Continue to location",
};
const wildlife = {
  frame: "230:1356",
  title: "Report Rare Species",
  heading: "Capture the sighting",
  description: "Record wildlife without disturbing it.",
  category: "Rare species",
  steps: 4,
  camera: require("../../../assets/figma/mobile/73d3b.svg"),
  gallery: require("../../../assets/figma/mobile/b0a1b.svg"),
  add: require("../../../assets/figma/mobile/aaa10.svg"),
  safety: require("../../../assets/figma/mobile/c4ee8.svg"),
  warning: "Respect marine wildlife",
  advice: "Keep a safe distance. Never touch animals.",
  cameraId: "255:593",
  galleryId: "255:599",
  nextId: "255:686",
  next: "230:2029",
  nextLabel: "Continue to species",
};

export function ReportPhotoStep({ animal = false }: { animal?: boolean }) {
  const { c } = useLiveData();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const scale = Math.min(width, 600) / 393;
  const previewHeight = Math.min(205 * scale, Math.max(110, height * 0.23));
  const [showPrivacy, setShowPrivacy] = useState(false);
  const step = animal ? wildlife : pollution;
  const photos: Photo[] = c.values.reportPhotos
    ? JSON.parse(c.values.reportPhotos)
    : [];
  const current = Math.min(
    Number(c.values.previewPhoto) || 0,
    Math.max(0, photos.length - 1),
  );
  const selected = photos[current];
  const full = photos.length >= maxReportPhotos;

  function add(camera: boolean) {
    if (full) return;
    c.run(async () => {
      const picked = await pickPhoto(camera);
      if (!picked) return;
      c.setValue("reportPhotos", JSON.stringify([...photos, picked]));
      c.setValue("previewPhoto", String(photos.length));
    });
  }
  function remove() {
    c.setValue(
      "reportPhotos",
      JSON.stringify(photos.filter((_, index) => index !== current)),
    );
    c.setValue("previewPhoto", String(Math.max(0, current - 1)));
  }

  return (
    <Frame
      toolbar={{
        title: tr(step.title),
        trailing: (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={tr("Photo privacy")}
            accessibilityState={{ expanded: showPrivacy }}
            onPress={() => setShowPrivacy((prev) => !prev)}
            style={s.iconButton}
          >
            <Image
              source={require("../../../assets/figma/mobile/9fd81.svg")}
              style={s.headerArt}
            />
            <Image
              source={require("../../../assets/figma/mobile/c9b94.svg")}
              style={s.info}
            />
          </Pressable>
        ),
      }}
      id={step.frame}
      width={393}
      height={852}
      background="#fff"
      bottomControls={
        <View
          style={{
            paddingHorizontal: 24 * scale,
            paddingTop: 0,
            marginBottom: -insets.bottom,
          }}
        >
          <Pressable
            accessibilityRole="button"
            testID={step.nextId}
            onPress={() => c.go(step.next)}
            style={s.next}
          >
            <Text style={s.nextText}>{tr(step.nextLabel)}</Text>
          </Pressable>
        </View>
      }
    >
      <FlowSection top={128} padding={24}>
        {showPrivacy && (
          <Text style={styles.body}>
            {tr(
              "Your original photos are visible to you and the report reviewers.",
            )}
          </Text>
        )}
        <View style={s.meta}>
          <Text style={s.caption}>
            {tr("STEP 1 / {steps}", { steps: step.steps })}
          </Text>
          <Text style={s.caption}>
            {tr(step.category).toLocaleUpperCase(uiLocale())}
          </Text>
        </View>
        <View style={s.track}>
          <View style={[s.progress, { width: animal ? "25%" : "16.67%" }]} />
        </View>
        <Text style={s.heading}>{tr(step.heading)}</Text>
        <Text style={styles.body}>{tr(step.description)}</Text>
        {selected ? (
          <View style={[s.preview, { height: previewHeight }]}>
            <Image
              source={{ uri: selected.uri }}
              accessibilityLabel={tr("Photo {value} preview", {
                value: current + 1,
              })}
              contentFit="contain"
              style={StyleSheet.absoluteFill}
            />
          </View>
        ) : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={tr("Choose first photo")}
            onPress={() => add(false)}
            style={[s.preview, s.empty, { height: previewHeight }]}
          >
            <Image source={step.gallery} style={s.emptyIcon} />
            <Text style={styles.title}>{tr("Add your first photo")}</Text>
            <Text style={s.hint}>
              {tr("Up to {maxReportPhotos} photos · optional", {
                maxReportPhotos,
              })}
            </Text>
          </Pressable>
        )}
        <View style={s.controls}>
          {[true, false].map((camera) => (
            <Pressable
              key={String(camera)}
              accessibilityRole="button"
              disabled={full}
              accessibilityState={{ disabled: full }}
              testID={camera ? step.cameraId : step.galleryId}
              onPress={() => add(camera)}
              style={[s.control, full && s.disabled]}
            >
              <Image
                source={camera ? step.camera : step.gallery}
                style={s.icon}
              />
              <Text style={s.controlText}>
                {camera ? tr("Camera") : tr("Gallery")}
              </Text>
            </Pressable>
          ))}
        </View>
        {Boolean(photos.length) && (
          <>
            <View style={s.meta}>
              <Text style={s.caption}>
                {tr("PHOTOS ATTACHED ({length})", { length: photos.length })}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={tr("Remove selected photo")}
                testID="reportRemovePhoto"
                onPress={remove}
                style={s.remove}
              >
                <Text style={s.controlText}>{tr("Remove")}</Text>
              </Pressable>
            </View>
            <View style={s.thumbs}>
              {photos.map((photo, index) => (
                <Pressable
                  key={photo.uri + index}
                  accessibilityRole="button"
                  accessibilityLabel={tr("Preview photo {value}", {
                    value: index + 1,
                  })}
                  accessibilityState={{ selected: index === current }}
                  onPress={() => c.setValue("previewPhoto", String(index))}
                  style={[s.thumb, index === current && s.active]}
                >
                  <Image
                    source={{ uri: photo.uri }}
                    style={StyleSheet.absoluteFill}
                    contentFit="cover"
                  />
                </Pressable>
              ))}
              {!full && (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={tr("Add another photo")}
                  onPress={() => add(false)}
                  style={s.thumb}
                >
                  <Image source={step.add} style={s.icon} />
                </Pressable>
              )}
            </View>
          </>
        )}
        <View style={[s.safety, animal && s.wildlife]}>
          <Image source={step.safety} style={s.icon} />
          <View style={s.description}>
            <Text style={styles.title}>{tr(step.warning)}</Text>
            <Text style={styles.body}>{tr(step.advice)}</Text>
          </View>
        </View>
      </FlowSection>
    </Frame>
  );
}

const s = StyleSheet.create({
  iconButton: {
    width: 44,
    height: 44,
    justifyContent: "center",
    alignItems: "center",
  },
  headerArt: { width: 43, height: 43 },
  info: { position: "absolute", width: 26, height: 24 },
  meta: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 6,
  },
  caption: {
    color: "#3f596b",
    fontFamily: "AfacadFlux_600SemiBold",
    fontSize: 13,
  },
  track: { height: 5, borderRadius: 3, backgroundColor: "#e6f3f8" },
  progress: { height: 5, borderRadius: 3, backgroundColor: "#43c4d6" },
  heading: {
    ...styles.heading,
    marginTop: 2,
    fontSize: 21,
    lineHeight: 25,
  },
  preview: {
    width: "100%",
    marginVertical: 2,
    borderRadius: 10,
    overflow: "hidden",
    backgroundColor: "#EAF4F7",
  },
  empty: {
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: "#8dbfcf",
    padding: 8,
  },
  emptyIcon: { width: 32, height: 32 },
  hint: { ...styles.body, textAlign: "center" },
  controls: { flexDirection: "row", gap: 8 },
  control: {
    flex: 1,
    minHeight: 44,
    padding: 6,
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderRadius: 23,
    backgroundColor: "#eaf8fb",
    borderWidth: 1,
    borderColor: "#d8e5ec",
  },
  controlText: {
    fontFamily: "AfacadFlux_600SemiBold",
    color: "#05617B",
    fontSize: 14,
  },
  disabled: { opacity: 0.5 },
  icon: { width: 23, height: 23 },
  remove: {
    minHeight: 32,
    justifyContent: "center",
    paddingHorizontal: 8,
  },
  thumbs: { flexDirection: "row", gap: 6, flexWrap: "wrap" },
  thumb: {
    width: '21%',
    aspectRatio: 1.1,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#BBD2DB',
    backgroundColor: '#F4FAFB',
  },
  active: { borderColor: "#087b96", borderWidth: 3 },
  safety: {
    marginTop: 2,
    padding: 10,
    borderRadius: 14,
    backgroundColor: '#FFF2EC',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  wildlife: { backgroundColor: "#e9f7ee" },
  description: { flex: 1, gap: 2 },
  next: {
    minHeight: 44,
    padding: 8,
    borderRadius: 24,
    backgroundColor: '#43C4D6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  nextText: {
    color: '#FFFFFF',
    fontFamily: 'AfacadFlux_700Bold',
    fontSize: 16,
    textAlign: 'center',
  },
});
