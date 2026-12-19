import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Image } from "expo-image";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { tr } from "../../i18n/messages";
import type { OceanNotification } from "../../lib/services";
import { noticeKind, notificationBody } from "./notificationCopy";
import { noticeBadge, noticeTime } from "./noticeMeta";
import { ReportEvidence } from "./ReportEvidence";

// The inbox notification card (Q-12 ReportInbox), shared with the admin announcement preview.
// Moved unchanged from ReportLists.tsx; this file must not import DesignApp, frames or screens.
export { noticeBadge, noticeTime };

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
    case "announcement":
      return require("../../../assets/figma/mobile/notice-announcement.svg");
    default:
      return null;
  }
}

// Sized from the card's own layout: a Svg sized only by absoluteFill can keep its first
// size on native when the card grows or shrinks (the live announcement preview does).
function NoticeHighlight({ size }: { size: { width: number; height: number } | null }) {
  return (
    <Svg
      style={StyleSheet.absoluteFill}
      width={size?.width}
      height={size?.height}
      pointerEvents="none"
    >
      <Defs>
        <LinearGradient id="notice-highlight" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0.24" stopColor="#FFFFFF" />
          <Stop offset="0.86" stopColor="#EFFFFB" />
        </LinearGradient>
      </Defs>
      <Rect
        width={size?.width ?? "100%"}
        height={size?.height ?? "100%"}
        rx={18}
        fill="url(#notice-highlight)"
      />
    </Svg>
  );
}

export function NoticeCard({
  notice: n,
  evidencePath,
  onPress,
  preview = false,
}: {
  notice: OceanNotification;
  /** First photo of the linked report, shown instead of the kind icon. */
  evidencePath?: string;
  onPress?: () => void;
  /** A non-interactive copy, e.g. the announcement preview. */
  preview?: boolean;
}) {
  const unread = !n.read_at;
  const pinned = !!n.pinned;
  const highlight = pinned || unread;
  const icon = noticeIcon(n);
  const body = notificationBody(n);
  const time = noticeTime(n.created_at);
  const state = unread ? tr("Unread") : tr("Read");
  const badge = noticeBadge(n);
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);

  return (
    <Pressable
      accessibilityRole={preview ? "text" : "button"}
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
        card.card,
        highlight && card.cardHighlight,
        pressed && card.pressed,
      ]}
      onPress={onPress}
      disabled={preview}
      onLayout={({ nativeEvent: { layout } }) => {
        // layout includes the border; absoluteFill children sit inside it.
        const width = layout.width - 2 * HIGHLIGHT_BORDER;
        const height = layout.height - 2 * HIGHLIGHT_BORDER;
        setSize((old) => (old?.width === width && old?.height === height ? old : { width, height }));
      }}
    >
      {highlight && <NoticeHighlight size={size} />}

      <View style={card.icon}>
        {evidencePath ? (
          <ReportEvidence path={evidencePath} thumbnail />
        ) : icon ? (
          <Image
            accessible={false}
            source={icon}
            style={card.iconImage}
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

      <View style={card.info}>
        <Text style={card.title} numberOfLines={2}>
          {tr(n.title)}
        </Text>
        <Text
          style={[card.body, pinned && card.bodyPinned]}
          numberOfLines={2}
        >
          {body}
        </Text>
        <View style={card.meta}>
          {badge && (
            <View
              style={[
                card.badge,
                pinned ? card.badgePinned : card.badgeImportant,
              ]}
            >
              <Text
                style={[
                  card.badgeText,
                  pinned
                    ? card.badgeTextPinned
                    : card.badgeTextImportant,
                ]}
              >
                {tr(badge)}
              </Text>
            </View>
          )}
          <Text style={[card.metaText, unread && card.timeUnread]}>
            {time}
          </Text>
          <View style={[card.dot, unread && card.dotUnread]} />
          <Text style={[card.metaText, unread && card.stateUnread]}>
            {state}
          </Text>
        </View>
      </View>

      <Image
        accessible={false}
        source={require("../../../assets/figma/mobile/notice-chevron.svg")}
        style={card.chevron}
        contentFit="contain"
      />
    </Pressable>
  );
}

const HIGHLIGHT_BORDER = 1;

const card = StyleSheet.create({
  pressed: { opacity: 0.75 },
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
  cardHighlight: { borderWidth: HIGHLIGHT_BORDER, borderColor: "#92DDE4" },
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
});
