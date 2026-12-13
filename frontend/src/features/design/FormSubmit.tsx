import { Keyboard, Pressable, StyleSheet, Text, View } from "react-native";

// Place this action in Frame.bottomControls so scrolling a long form never moves it behind a tab.
export function FormSubmit({
  id,
  label,
  onPress,
}: {
  id: string;
  label: string;
  onPress: () => void;
}) {
  return (
    <View style={s.bar}>
      <Pressable
        testID={id}
        accessibilityRole="button"
        onPress={() => {
          Keyboard.dismiss();
          onPress();
        }}
        style={({ pressed }) => [s.action, pressed && s.pressed]}
      >
        <Text style={s.label}>{label}</Text>
      </Pressable>
    </View>
  );
}

const s = StyleSheet.create({
  bar: {
    paddingHorizontal: 20,
    paddingVertical: 8,
    paddingBottom: 0,
    backgroundColor: "#fff",
  },
  action: {
    alignItems: "center",
    justifyContent: "center",
    minHeight: 46,
    padding: 10,
    backgroundColor: "#43c4d6",
    borderRadius: 25,
  },
  pressed: { backgroundColor: "#094f60" },
  label: {
    fontFamily: "AfacadFlux_700Bold",
    fontSize: 16,
    color: "#fff",
    textAlign: "center",
  },
});
