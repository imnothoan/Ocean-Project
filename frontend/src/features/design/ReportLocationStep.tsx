import { tr } from "../../i18n/messages";
import { ReportObservationTime } from "./ReportObservationTime";
import { useState } from "react";
import * as Location from "expo-location";
import {
  Keyboard,
  Platform,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from "react-native";
import { Frame } from "./components";
import { FormSubmit } from "./FormSubmit";
import { FlowSection, SmallButton, styles, useLiveData } from "./live";
import { currentMapLocation } from "./FilterPanels";
import ReportLocationMap from "./ReportLocationMap";
import { formatCoordinates, parseReportCoordinates } from "./reportLocation";
import { Image } from "expo-image";

export function ReportLocationStep({ animal = false }: { animal?: boolean }) {
  const { c } = useLiveData();
  const v = c.values,
    location = v.reportLocation || "";
  const locationName = v.reportLocationName || "";
  const [query, setQuery] = useState(locationName || location);
  const { height } = useWindowDimensions();

  const mapHeight = Math.min(185, Math.max(120, height * 0.19));
  const point = parseReportCoordinates(location);
  const submitId = animal ? "255:871" : "242:4769";
  function choose(value: string, name = "") {
    c.setValue("reportLocation", value);
    c.setValue("reportLocationName", name);
    setQuery(name || value);
  }
  function locate() {
    c.run(async () => choose(await currentMapLocation()));
  }
  function search() {
    c.run(async () => {
      Keyboard.dismiss();

      const name = query.trim();

      if (!name) throw new Error("Enter a place or tap the map.");

      const parsed = parseReportCoordinates(name);

      if (parsed) {
        choose(formatCoordinates(parsed));
        return;
      }

      if (
        Platform.OS === "android" &&
        !(await Location.requestForegroundPermissionsAsync()).granted
      ) {
        throw new Error(
          "Choose a point on the map or continue with the place name.",
        );
      }

      const [found] = await Location.geocodeAsync(name);

      if (!found) {
        throw new Error(
          "Place not found. Tap the map or continue with the place name.",
        );
      }

      choose(formatCoordinates(found), name);
    });
  }
  return (
    <Frame
      toolbar={{
        title: animal ? tr("Report rare species") : tr("Report pollution"),
      }}
      id={c.id}
      width={393}
      height={852}
      background="#fff"
      bottomControls={
        <FormSubmit
          id={submitId}
          label={animal ? tr("Review sighting") : tr("Confirm location")}
          onPress={c.binding.actions[submitId]}
        />
      }
    >
      <FlowSection top={128}>
        <View style={s.stepHeader}>
          <Text style={s.label}>
            {animal ? tr("STEP 3 / 4") : tr("STEP 2 / 6")}
          </Text>

          {animal && <Text style={s.label}>{tr("RARE SPECIES")}</Text>}
        </View>{" "}
        <View style={s.track}>
          <View style={[s.progress, { width: animal ? "75%" : "33%" }]} />
        </View>
        <Text style={styles.heading}>
          {animal ? tr("Where did you see it?") : tr("Mark the location")}
        </Text>
        {animal && (
          <Text style={s.description}>
            {tr("Exact wildlife locations are kept private.")}
          </Text>
        )}
        <TextInput
          accessibilityLabel={tr("Address or coordinates")}
          placeholder={tr("Search address or place")}
          value={query}
          onChangeText={(value) => {
            setQuery(value);
            c.setValue("reportLocation", value);
            c.setValue("reportLocationName", "");
          }}
          onSubmitEditing={search}
          returnKeyType="search"
          style={s.field}
        />
        {!!point && (
          <>
            <Text style={s.label}>{tr("Location name")}</Text>

            <TextInput
              placeholder={tr("Enter location name")}
              value={locationName}
              onChangeText={(name) => c.setValue("reportLocationName", name)}
              style={[s.field, { minHeight: 38 }]}
            />
          </>
        )}
        <View style={s.row}>
          <SmallButton label={tr("Use my location")} onPress={locate} />
        </View>
        <View style={[s.map, animal && { height: mapHeight }]}>
          <ReportLocationMap
            location={location}
            onPick={(p) => choose(formatCoordinates(p))}
          />
        </View>

        {animal && (
          <>
            <Text style={s.label}>{tr("Sighting date & time")}</Text>
            <ReportObservationTime />
            <Text style={s.label}>{tr("Behavior / notes")}</Text>
            <TextInput
              accessibilityLabel={tr("Behavior and notes")}
              placeholder={tr("What did you observe?")}
              multiline
              value={v.observation || ""}
              onChangeText={(t) => c.setValue("observation", t)}
              style={[s.field, { minHeight: 66 }]}
            />
          </>
        )}
        <View style={s.privacy}>
          <View style={s.badge}>
            <Image
              source={require("../../../assets/figma/mobile/dc501.svg")}
              style={s.icon}
            />
          </View>
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={styles.title}>{tr("Share an approximate pin")}</Text>
            <Text style={styles.body}>
              {tr("{value} Your notes and photos stay private.", {
                value: !point
                  ? tr("Select a pin to share the area after review.")
                  : animal
                    ? tr(
                        "After review, others can see a broad area, about 11 km across.",
                      )
                    : tr(
                        "After review, others can see the area rounded to about 1 km.",
                      ),
              })}
            </Text>
          </View>
          <Switch
            accessibilityLabel={tr("Share an approximate pin after review")}
            disabled={!point}
            value={!!point && v.shareMapPin === "yes"}
            onValueChange={(on) => c.setValue("shareMapPin", on ? "yes" : "")}
          />
        </View>
      </FlowSection>
    </Frame>
  );
}
const s = StyleSheet.create({
  description: {
    fontSize: 13,
    lineHeight: 17,
    color: "#3f596b",
    fontFamily: "AfacadFlux_400Regular",
  },
  stepHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flexWrap: "wrap",
  },
  label: {
    fontSize: 15,
    color: "#395969",
    fontFamily: "AfacadFlux_600SemiBold",
  },
  track: { height: 5, borderRadius: 4, backgroundColor: "#e1f1f5" },
  progress: { height: 5, borderRadius: 4, backgroundColor: "#43c4d6" },
  field: {
    borderColor: "#cbdce3",
    borderWidth: 1,
    borderRadius: 11,
    minHeight: 45,
    paddingHorizontal: 12,
    paddingVertical: 9,
    color: "#203e4c",
    fontSize: 16,
    fontFamily: "AfacadFlux_400Regular",
  },
  map: {
    height: 205,
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: "#e2f3f8",
  },
  privacy: {
    flexDirection: "row",
    gap: 6,
    alignItems: "center",
    padding: 12,
    backgroundColor: "#eaf8fb",
    borderRadius: 14,
  },
  badge: {
    width: 43,
    height: 43,
    borderRadius: 22,
    backgroundColor: "#CFF4FA",
    alignItems: "center",
    justifyContent: "center",
  },
  icon: {
    width: 22,
    height: 22,
  },
});
