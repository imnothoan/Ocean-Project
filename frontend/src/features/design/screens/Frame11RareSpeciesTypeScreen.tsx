import { tr } from "../../../i18n/messages";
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
import { Frame, useKeyboardOpen } from "../components";
import { matchesQuery } from "../communityView";
import { GuideThumbnail } from "../GuideCatalog";
import { FlowSection, SmallButton, styles, useLiveData } from "../live";
import { useGuides } from "../useGuides";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { recognizeSpecies, type SpeciesPrediction } from "../speciesAI";
import type { Photo } from "../media";

type Choice = {
  title: string;
  displayTitle?: string;
  subtitle: string;
  id: string;
  photo?: number;
  slug?: string;
};

// Standard answers drawn in Figma 230:2029. Additional species come from the published field guide.
const suggested: Choice[] = [
  {
    title: "Green sea turtle",
    subtitle: "Chelonia mydas",
    id: "255:720",
    photo: require("../../../../assets/figma/mobile/ebf16.png"),
  },
  {
    title: "Hawksbill sea turtle",
    subtitle: "Eretmochelys imbricata",
    id: "255:746",
    photo: require("../../../../assets/figma/mobile/ad719.png"),
  },
  {
    title: "Loggerhead sea turtle",
    subtitle: "Caretta caretta",
    id: "species-loggerhead",
    photo: require("../../../../assets/species/olive-ridley.jpg"),
  },
  {
    title: "Olive ridley sea turtle",
    subtitle: "Lepidochelys olivacea",
    id: "species-olive-ridley",
    photo: require("../../../../assets/species/loggerhead.jpg"),
  },
  {
    title: "Dugong",
    subtitle: "Dugong dugon",
    id: "255:771",
    photo: require("../../../../assets/figma/mobile/aec38.png"),
  },
];
const unsure = {
  title: "Not sure",
  subtitle: "A reviewer can help identify",
  id: "255:785",
};

export function Frame11RareSpeciesTypeScreen() {
  const { c } = useLiveData();
  const insets = useSafeAreaInsets();
  const keyboardOpen = useKeyboardOpen();
  const guide = useGuides("species");
  const [query, setQuery] = useState("");
  const [showAll, setShowAll] = useState(false);
  const selected = c.values.species;

  const photos: Photo[] = c.values.reportPhotos
    ? JSON.parse(c.values.reportPhotos)
    : [];

  const photo =
    photos[
      Math.min(
        Number(c.values.previewPhoto) || 0,
        Math.max(0, photos.length - 1),
      )
    ];

  const [ai, setAi] = useState<{
    uri: string;
    loading: boolean;
    result?: SpeciesPrediction;
    error?: boolean;
  }>();

  const currentAI = ai?.uri === photo?.uri ? ai : undefined;
  const suggestion = currentAI?.result?.suggestion;

  async function identify() {
    if (!photo || currentAI?.loading) return;

    setAi({ uri: photo.uri, loading: true });

    try {
      console.log("[AI1 PHOTO]", photo);
      const result = await recognizeSpecies(photo);
      console.log("[AI1 RESULT]", result);

      setAi((previous) =>
        previous?.uri === photo.uri
          ? { uri: photo.uri, loading: false, result }
          : previous,
      );
    } catch (error) {
      console.error("[AI1 ERROR]", error);
      setAi((previous) =>
        previous?.uri === photo.uri
          ? { uri: photo.uri, loading: false, error: true }
          : previous,
      );
    }
  }

  const searching = !!query.trim();
  const catalog: Choice[] = guide.rows
    .filter(
      (entry) => !suggested.some((item) => item.title === entry.canonicalTitle),
    )
    .map((entry) => ({
      title: entry.canonicalTitle,
      displayTitle: entry.title,
      subtitle: entry.summary,
      slug: entry.slug,
      id: "species-" + entry.slug,
    }));
  if (
    selected &&
    selected !== unsure.title &&
    ![...suggested, ...catalog].some((item) => item.title === selected)
  ) {
    catalog.push({
      title: selected,
      subtitle: "Selected in this report",
      id: "selected-species",
    });
  }
  const choices = [
    ...suggested,
    ...catalog.filter(
      (item) => showAll || searching || item.title === selected,
    ),
  ].filter((item) =>
    matchesQuery(
      query,
      item.title,
      item.displayTitle,
      tr(item.title),
      item.subtitle,
    ),
  );
  const canContinue =
    selected === unsure.title ||
    choices.some((choice) => choice.title === selected);

  function select(choice: Choice) {
    Keyboard.dismiss();
    c.setValue("species", choice.title);
  }
  return (
    <Frame
      toolbar={{
        title: tr("Report Rare Species"),
        backId: "892:2903",
        trailing: (
          <Pressable
            testID="892:2906"
            accessibilityRole="button"
            accessibilityLabel={
              showAll ? tr("Show suggested species") : tr("Browse all species")
            }
            accessibilityState={{ expanded: showAll }}
            aria-expanded={showAll}
            onPress={() => {
              Keyboard.dismiss();
              setQuery("");
              setShowAll(!showAll);
            }}
            style={s.headerButton}
          >
            <Image
              source={require("../../../../assets/figma/mobile/9fd81.svg")}
              style={s.headerArt}
            />
            <Image
              source={require("../../../../assets/figma/mobile/c9b94.svg")}
              style={s.menuIcon}
            />
          </Pressable>
        ),
      }}
      id="230:2029"
      width={393}
      height={852}
      background="#fff"
      bottomControls={
        <View
          style={{
            paddingHorizontal: 24,
            marginBottom: keyboardOpen ? 0 : -insets.bottom,
          }}
        >
          <Pressable
            testID="255:799"
            accessibilityRole="button"
            accessibilityLabel={tr("Continue")}
            disabled={!canContinue}
            accessibilityState={{ disabled: !canContinue }}
            onPress={() => {
              Keyboard.dismiss();
              c.go("230:2121");
            }}
            style={[s.next, !canContinue && s.disabled]}
          >
            <Text style={s.nextLabel}>{tr("Continue")}</Text>
          </Pressable>
        </View>
      }
    >
      <FlowSection top={128} padding={24}>
        <View style={s.header}>
          <Text style={s.tag}>{tr("STEP 2 / 4")}</Text>
          <Text style={s.tag}>{tr("RARE SPECIES")}</Text>
        </View>
        <View style={s.track}>
          <View style={s.progress} />
        </View>
        <Text style={[styles.heading, s.heading]}>
          {tr("Which species was it?")}
        </Text>

        {photo && (
          <View style={s.aiPanel}>
            <View style={s.aiHeader}>
              <Text style={s.name}>{tr("AI identification")}</Text>

              {(currentAI?.result || currentAI?.error) &&
                !currentAI?.loading && (
                  <Pressable accessibilityRole="button" onPress={identify}>
                    <Text style={s.aiRetry}>↻ {tr("Retry")}</Text>
                  </Pressable>
                )}
            </View>

            {!currentAI?.result && !currentAI?.error && (
              <>
                <Text style={s.subtitle}>
                  {tr("Get a species suggestion from your photo.")}
                </Text>

                <Pressable
                  accessibilityRole="button"
                  disabled={currentAI?.loading}
                  onPress={identify}
                  style={[s.aiButton, currentAI?.loading && { opacity: 0.6 }]}
                >
                  <Text style={s.aiButtonText}>
                    {tr(
                      currentAI?.loading
                        ? "Analyzing photo…"
                        : "Identify with AI",
                    )}
                  </Text>
                </Pressable>
              </>
            )}

            {suggestion && !currentAI?.result?.needs_review && (
              <>
                <View style={s.aiResult}>
                  <Image
                    source={{ uri: photo.uri }}
                    style={s.photo}
                    contentFit="cover"
                  />

                  <View style={s.copy}>
                    <Text style={s.name}>{tr(suggestion.species)}</Text>

                    <Text style={s.subtitle}>{suggestion.scientific_name}</Text>

                    <Text style={s.aiScore}>
                      {tr("Prediction score")}:{" "}
                      {(currentAI!.result!.score * 100).toFixed(1)}%
                    </Text>
                  </View>
                </View>

                {selected === suggestion.species ? (
                  <View style={s.aiSelected}>
                    <Text style={s.aiSelectedText}>✓ {tr("Selected")}</Text>
                  </View>
                ) : (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => {
                      Keyboard.dismiss();
                      setQuery("");
                      c.setValue("species", suggestion.species);
                    }}
                    style={s.aiButton}
                  >
                    <Text style={s.aiButtonText}>{tr("Use suggestion")}</Text>
                  </Pressable>
                )}
              </>
            )}

            {currentAI?.result?.needs_review && (
              <Text style={s.subtitle}>
                {tr(
                  "AI could not identify this species. Please select manually.",
                )}
              </Text>
            )}

            {currentAI?.error && (
              <Text style={s.subtitle}>
                {tr("AI is unavailable. Please try again or select manually.")}
              </Text>
            )}
          </View>
        )}
        <View style={s.search}>
          <Image
            source={require("../../../../assets/figma/mobile/1bf9d.svg")}
            style={s.icon}
          />
          <TextInput
            testID="255:718"
            accessibilityLabel={tr("Search species")}
            value={query}
            onChangeText={setQuery}
            placeholder={tr("Search species")}
            placeholderTextColor="#526b79"
            autoCorrect={false}
            returnKeyType="search"
            onSubmitEditing={() => Keyboard.dismiss()}
            style={s.input}
          />
          {!!query && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={tr("Clear search")}
              onPress={() => setQuery("")}
              style={s.clear}
            >
              <Text style={s.link}>{tr("Clear")}</Text>
            </Pressable>
          )}
        </View>
        {(showAll || searching) && guide.loading && (
          <Text style={styles.body}>{tr("Loading the species library…")}</Text>
        )}
        {(showAll || searching) && !!guide.error && (
          <View style={s.copy}>
            <Text accessibilityLiveRegion="polite" style={styles.body}>
              {tr("The species library could not load.")}
            </Text>
            <SmallButton
              label={tr("Retry species library")}
              onPress={guide.retry}
            />
          </View>
        )}
        {!choices.length && !guide.loading && !guide.error && (
          <Text style={styles.body}>{tr("No species match this search.")}</Text>
        )}
        {[...choices, unsure].map((choice: Choice) => {
          const checked = choice.title === selected;
          return (
            <Pressable
              key={choice.id}
              testID={choice.id}
              accessibilityRole="radio"
              accessibilityLabel={choice.displayTitle ?? tr(choice.title)}
              accessibilityState={{ checked }}
              aria-checked={checked}
              onPress={() => select(choice)}
              style={[s.card, checked && s.selected]}
            >
              <View style={s.photo}>
                {choice.photo ? (
                  <Image
                    source={choice.photo}
                    contentFit="cover"
                    style={StyleSheet.absoluteFill}
                  />
                ) : choice.slug ? (
                  <GuideThumbnail slug={choice.slug} compact />
                ) : (
                  <Image
                    source={require("../../../../assets/figma/mobile/4c6dd.svg")}
                    style={s.icon}
                  />
                )}
              </View>
              <View style={s.copy}>
                <Text style={s.name}>
                  {choice.displayTitle ?? tr(choice.title)}
                </Text>
                <Text style={s.subtitle}>
                  {choice === unsure ? tr(choice.subtitle) : choice.subtitle}
                </Text>
              </View>
              <View style={[s.radio, checked && s.checked]}>
                {checked && <View style={s.dot} />}
              </View>
            </Pressable>
          );
        })}
        <View style={s.tip}>
          <View style={s.badge}>
            <Image
              source={require("../../../../assets/figma/mobile/dc501.svg")}
              style={s.icon}
            />
          </View>
          <View style={s.copy}>
            <Text style={s.name}>{tr("Identification tip")}</Text>
            <Text style={s.subtitle}>
              {tr("Use a photo when identification is uncertain.")}
            </Text>
          </View>
        </View>
      </FlowSection>
    </Frame>
  );
}

const s = StyleSheet.create({
  aiHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  aiRetry: {
    fontSize: 14,
    fontFamily: "AfacadFlux_600SemiBold",
    color: "#189F83",
    paddingVertical: 5,
  },

  aiSelected: {
    backgroundColor: "#D5F3E9",
    borderRadius: 18,
    padding: 8,
    alignItems: "center",
  },

  aiSelectedText: {
    fontSize: 14,
    fontFamily: "AfacadFlux_600SemiBold",
    color: "#087457",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 6,
  },
  headerButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  headerArt: { width: 43, height: 43 },
  menuIcon: { width: 26, height: 24, position: "absolute" },
  tag: { fontSize: 14, fontFamily: "AfacadFlux_600SemiBold", color: "#3f596b" },
  track: { height: 5, borderRadius: 3, backgroundColor: "#e6f3f8" },
  progress: {
    width: "50%",
    height: 5,
    borderRadius: 3,
    backgroundColor: "#43c4d6",
  },
  heading: { fontSize: 23, marginTop: 6 },
  search: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: "#d8e5ec",
    minHeight: 44,
    paddingHorizontal: 12,
    marginTop: 5,
  },
  icon: { width: 22, height: 22 },
  input: {
    flex: 1,
    minWidth: 0,
    paddingVertical: 9,
    color: "#091727",
    fontFamily: "AfacadFlux_400Regular",
    fontSize: 16,
  },
  clear: { minHeight: 44, justifyContent: "center" },
  link: {
    color: "#006c86",
    fontSize: 15,
    fontFamily: "AfacadFlux_600SemiBold",
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 69,
    paddingVertical: 6,
    paddingLeft: 9,
    paddingRight: 15,
    borderWidth: 1,
    borderColor: "#d8e5ec",
    borderRadius: 12,
  },
  selected: { borderColor: "#43c4d6", backgroundColor: "#eaf8fb" },
  photo: {
    width: 63,
    height: 55,
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: "#eaf8fb",
    justifyContent: "center",
    alignItems: "center",
  },
  copy: { flex: 1, minWidth: 0, gap: 2 },
  name: {
    fontFamily: "AfacadFlux_600SemiBold",
    fontSize: 16,
    color: "#091727",
  },
  subtitle: {
    fontFamily: "AfacadFlux_400Regular",
    fontSize: 14,
    color: "#3f596b",
  },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#cadde4",
    alignItems: "center",
    justifyContent: "center",
  },
  checked: { backgroundColor: "#0186a8", borderColor: "#0186a8" },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: "#fff" },
  tip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 65,
    padding: 10,
    marginTop: 8,
    borderRadius: 13,
    backgroundColor: "#eaf8fb",
  },
  badge: {
    width: 43,
    height: 43,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#cff4fa",
  },
  next: {
    backgroundColor: "#43C4D6",
    minHeight: 44,
    padding: 8,
    marginTop: 7,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  disabled: { backgroundColor: "#d8e5ec" },
  nextLabel: {
    fontSize: 17,
    fontFamily: "AfacadFlux_700Bold",
    color: "#FFFFFF",
  },

  aiPanel: {
    padding: 12,
    gap: 8,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: "#CDE9DC",
    backgroundColor: "#E8F8F3",
  },

  aiButton: {
    minHeight: 38,
    backgroundColor: "#149B7D",
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    padding: 8,
  },

  aiButtonText: {
    fontSize: 14,
    fontFamily: "AfacadFlux_700Bold",
    color: "#FFFFFF",
  },

  aiResult: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },

  aiScore: {
    fontSize: 13,
    fontFamily: "AfacadFlux_600SemiBold",
    color: "#087457",
  },
});
