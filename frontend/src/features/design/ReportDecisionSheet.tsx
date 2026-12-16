import { tr } from "../../i18n/messages";
import { useState } from "react";
import { Image } from "expo-image";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { api } from "../../lib/api";
import { SlidingSheet } from "./SlidingSheet";
import { styles, useLiveData } from "./live";
import { reviewReasons } from "./notificationCopy";

const reasonIcons = {
  "Incorrect location": require("../../../assets/figma/mobile/b75cf.svg"),
  "Already cleaned": require("../../../assets/figma/mobile/79aec.svg"),
  "Spam or incorrect report": require("../../../assets/figma/mobile/b75cf.svg"),
  "Unclear photo": require("../../../assets/figma/mobile/fb5c3.svg"),
};

export function ReportDecisionSheet({ reject = false }: { reject?: boolean }) {
  const { c, data, loading, applyReportUpdate } = useLiveData();
  const report = data.reports.find((row) => row.id === c.values.reportId);
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const resolve = report?.status === "reviewing";
  const pending = report?.status === "submitted" || resolve;
  const title = reject
    ? "Reject report"
    : resolve
      ? "Resolve report"
      : "Accept report";
  const canSave = !saving && !!report && pending && (!reject || !!reason);
  function submit() {
    if (!canSave || !report) return;
    c.run(async () => {
      setSaving(true);
      setSaveError("");
      try {
        const next = reject ? "rejected" : resolve ? "resolved" : "reviewing";
        const { error } = await api.post(`/api/reports/${report.id}/review`, {
          expected_status: report.status,
          next_status: next,
          reason: reject ? reason : "",
        });
        if (error) {
          const stale =
            error.message === "Report has already changed. Refresh and retry.";
          setSaveError(
            stale ? error.message : "Could not save the decision. Try again.",
          );
          if (stale) c.refresh('reports');
          return;
        }
        applyReportUpdate(report, { status: next });
        c.go("292:4022");
      } catch {
        setSaveError("Could not save the decision. Try again.");
      } finally {
        setSaving(false);
      }
    }, true);
  }
  return (
    <SlidingSheet
      id={reject ? "689:426" : "689:327"}
      title={tr(title)}
      dismissible={!saving}
      edge="bottom"
      onClose={c.back}
      footer={(dismiss) => (
        <View style={s.actions}>
          <Pressable
            accessibilityRole="button"
            disabled={saving}
            onPress={() => dismiss()}
            style={[s.button, s.cancel]}
          >
            <Text style={s.label}>{tr("Cancel")}</Text>
          </Pressable>
          {pending && (
            <Pressable
              accessibilityRole="button"
              disabled={!canSave}
              accessibilityState={{ disabled: !canSave }}
              testID={reject ? "689:475" : "689:379"}
              onPress={submit}
              style={[
                s.button,
                reject ? s.reject : s.approve,
                !canSave && s.disabled,
              ]}
            >
              <Text style={[s.label, s.light]}>
                {saving
                  ? tr("Saving…")
                  : reject
                    ? tr("Reject report")
                    : resolve
                      ? tr("Resolve report")
                      : tr("Confirm")}
              </Text>
            </Pressable>
          )}
        </View>
      )}
    >
      {() => (
        <View style={s.body}>
          {!!saveError && (
            <Text
              accessibilityRole="alert"
              accessibilityLiveRegion="polite"
              style={s.error}
            >
              {tr(saveError)}
            </Text>
          )}
          {report ? (
            <>
              <View style={styles.row}>
                <Text style={styles.title}>{report.title}</Text>
                <Text style={styles.body}>
                  {report.details?.locationName || report.location}
                </Text>
              </View>
              {pending ? (
                <>
                  <Text style={styles.body}>
                    {reject
                      ? tr("Choose the reason the reporter will receive.")
                      : resolve
                        ? tr(
                            "Mark the issue as resolved and notify the reporter.",
                          )
                        : tr(
                            "Move this report into review and notify the reporter.",
                          )}
                  </Text>
                  {reject &&
                    reviewReasons.map((option) => {
                      const checked = reason === option;
                      return (
                        <Pressable
                          key={option}
                          accessibilityRole="radio"
                          accessibilityState={{ checked, disabled: saving }}
                          disabled={saving}
                          aria-checked={checked}
                          accessibilityLabel={tr(option)}
                          onPress={() => setReason(option)}
                          style={[s.reason, checked && s.picked]}
                        >
                          <Image source={reasonIcons[option]} style={s.icon} />
                          <Text style={styles.title}>{tr(option)}</Text>
                        </Pressable>
                      );
                    })}
                </>
              ) : (
                <Text style={styles.body}>
                  {tr("This report has already been {status}.", {
                    status: tr(report.status),
                  })}
                </Text>
              )}
            </>
          ) : (
            <Text style={styles.body}>
              {loading
                ? tr("Loading report…")
                : tr(
                    "Choose a report from the review queue to make a decision.",
                  )}
            </Text>
          )}
        </View>
      )}
    </SlidingSheet>
  );
}
const s = StyleSheet.create({
  body: { gap: 10 },
  actions: { flex: 1, flexDirection: "row", gap: 8 },
  button: {
    flex: 1,
    minHeight: 46,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 16,
    padding: 9,
  },
  cancel: { backgroundColor: "#edf4f6" },
  reject: { backgroundColor: "#a64037" },
  approve: { backgroundColor: "#08798b" },
  label: { ...styles.title, textAlign: "center" },
  light: { color: "#fff" },
  disabled: { opacity: 0.5 },
  error: { color: "#8b352f", fontSize: 15 },
  reason: {
    ...styles.row,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  picked: { borderColor: "#a64037", backgroundColor: "#fff2ed" },
  icon: { width: 20, height: 20 },
});
