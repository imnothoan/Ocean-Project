import { Image } from "expo-image";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { tr } from "../../../i18n/messages";
import { Frame } from "../components";
import { FormSubmit } from "../FormSubmit";
import { FlowSection, useLiveData } from "../live";

const levels = [
  {
    value: "Low",
    id: "242:4800",
    description: "Small amount, limited impact",
    background: "#E8F8F3",
    icon: require("../../../../assets/figma/mobile/3bf11.svg"),
  },
  {
    value: "Moderate",
    id: "242:4818",
    description: "Visible waste in one area",
    background: "#FFF7E1",
    icon: require("../../../../assets/figma/mobile/3aa03.svg"),
  },
  {
    value: "High",
    id: "242:4827",
    description: "Large amount or wildlife at risk",
    background: "#FFF2EC",
    icon: require("../../../../assets/figma/mobile/30f7b.svg"),
  },
  {
    value: "Critical",
    id: "242:4838",
    description: "Immediate danger / hazardous spill",
    background: "#FFEDEF",
    icon: require("../../../../assets/figma/mobile/43ff6.svg"),
  },
];

export function Frame4PollutionSeverityScreen() {
  const { c } = useLiveData();

  return (
    <Frame
      toolbar={{
        title: "Report Pollution",
        backId: "892:3059",
      }}
      id="230:1261"
      width={393}
      height={852}
      background="#FFFFFF"
      bottomControls={
        <FormSubmit
          id="242:4855"
          label={tr("Continue")}
          onPress={c.binding.actions["242:4855"]}
        />
      }
    >
      <FlowSection top={120} padding={24}>
        <View style={s.stepHeader}>
          <Text style={s.label}>{tr("STEP 3 / 6")}</Text>

          <Text style={s.label}>{tr("POLLUTION")}</Text>
        </View>

        <View style={s.track}>
          <View style={s.progress} />
        </View>

        <Text style={s.heading}>{tr("How serious is it?")}</Text>

        <Text style={s.description}>
          {tr("Choose the best match for your observation.")}
        </Text>

        <View style={s.options}>
          {levels.map((item) => {
            const selected = c.values.severity === item.value;

            return (
              <Pressable
                key={item.value}
                testID={item.id}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                onPress={() => c.setValue("severity", item.value)}
                style={[s.card, selected && s.selected]}
              >
                <View style={[s.badge, { backgroundColor: item.background }]}>
                  <Image source={item.icon} style={s.icon} />
                </View>

                <View style={s.info}>
                  <Text style={s.title}>{tr(item.value)}</Text>

                  <Text style={s.description}>{tr(item.description)}</Text>
                </View>

                <View style={[s.radio, selected && s.radioSelected]}>
                  {selected && <View style={s.radioDot} />}
                </View>
              </Pressable>
            );
          })}
        </View>

        <View style={s.notice}>
          <View style={s.noticeBadge}>
            <Image
              source={require("../../../../assets/figma/mobile/93212.svg")}
              style={s.icon}
            />
          </View>

          <View style={s.info}>
            <Text style={s.title}>{tr("Not sure?")}</Text>

            <Text style={s.description}>
              {tr("A reviewer may update the severity after checking.")}
            </Text>
          </View>
        </View>
      </FlowSection>
    </Frame>
  );
}

const s = StyleSheet.create({
  stepHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
  },

  label: {
    fontFamily: "AfacadFlux_600SemiBold",
    fontSize: 13,
    color: "#3F596B",
  },

  track: {
    height: 5,
    borderRadius: 4,
    backgroundColor: "#E6F3F8",
  },

  progress: {
    width: "50%",
    height: 5,
    borderRadius: 4,
    backgroundColor: "#43C4D6",
  },

  heading: {
    fontFamily: "AfacadFlux_700Bold",
    fontSize: 23,
    lineHeight: 28,
    color: "#091727",
    marginTop: 5,
  },

  description: {
    fontFamily: "AfacadFlux_400Regular",
    fontSize: 13,
    lineHeight: 17,
    color: "#3F596B",
  },

  options: {
    gap: 8,
    marginTop: 8,
  },

  card: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 66,
    padding: 10,
    gap: 10,
    borderWidth: 1,
    borderColor: "#D8E5EC",
    backgroundColor: "#FFFFFF",
    borderRadius: 13,
  },

  selected: {
    borderColor: "#43C4D6",
    backgroundColor: "#EAF8FB",
  },

  badge: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: "center",
    justifyContent: "center",
  },

  icon: {
    width: 22,
    height: 22,
  },

  info: {
    flex: 1,
    gap: 3,
  },

  title: {
    fontFamily: "AfacadFlux_700Bold",
    fontSize: 16,
    lineHeight: 20,
    color: "#091727",
  },

  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#D8E5EC",
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },

  radioSelected: {
    backgroundColor: "#0186A8",
    borderColor: "#0186A8",
  },

  radioDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#FFFFFF",
  },

  notice: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 12,
    borderRadius: 13,
    backgroundColor: "#A0DCF2",
    marginTop: 16,
  },

  noticeBadge: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#EAF8FB",
    alignItems: "center",
    justifyContent: "center",
  },
});
