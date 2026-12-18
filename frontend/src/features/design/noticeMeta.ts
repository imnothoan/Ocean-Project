import { tr, trCount, uiLocale } from "../../i18n/messages";
import type { OceanNotification } from "../../lib/services";
import { noticeImportant } from "./notificationCopy";

// Pure helpers of the notification card (NoticeCard.tsx), kept free of react-native for tests.

export function noticeTime(iso: string) {
  const created = new Date(iso);
  const minutes = Math.floor((Date.now() - created.getTime()) / 60000);
  if (minutes < 1) return tr("Just now");
  if (minutes < 60) return trCount(minutes, "{count} min ago", "{count} mins ago");
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return trCount(hours, "{count} hour ago", "{count} hours ago");
  const days = Math.floor(hours / 24);
  if (days === 1) return tr("Yesterday");
  if (days < 7) return trCount(days, "{count} day ago", "{count} days ago");
  return created.toLocaleDateString(uiLocale());
}

/** The card's badge: pinned wins over important. The label is a translation key. */
export function noticeBadge(n: OceanNotification): "PINNED" | "IMPORTANT" | null {
  return n.pinned ? "PINNED" : noticeImportant(n) ? "IMPORTANT" : null;
}
