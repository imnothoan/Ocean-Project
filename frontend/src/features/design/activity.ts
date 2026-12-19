import { tr } from '../../i18n/messages';
import type { ProjectData } from './useProjectData';
export type XpEntry = {
  id: string;
  kind: 'report' | 'checkin' | 'learning' | 'sorting' | 'support';
  source: string;
  earned_at: string;
  xp: number;
};
export const missionTimeZone = 'Asia/Ho_Chi_Minh';
const missionCalendar = new Intl.DateTimeFormat('en-CA', {
  timeZone: missionTimeZone,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});
export function missionDay(date: Date) {
  const parts = missionCalendar.formatToParts(date);
  return ['year', 'month', 'day'].map((part) => parts.find((p) => p.type === part)!.value).join('-');
}
export function lifetimeXp(entries: XpEntry[] | null) {
  return entries?.reduce((sum, award) => sum + award.xp, 0) ?? 0;
}

export const activityKinds = [
  'Event check-ins',
  'Verified reports',
  'Learning',
  'Community support',
  'Rewards',
] as const;
export type Activity = {
  title: string;
  date: string;
  points: number;
  claimId?: string;
  kind: (typeof activityKinds)[number];
};
export function memberActivity(
  data: Pick<ProjectData, 'earnings' | 'reports' | 'events' | 'claims'>,
  userId?: string,
): Activity[] {
  if (!userId) return [];
  const reports = new Map(data.reports.map(r => [r.id, r.title]));
  const events = new Map(data.events.map(e => [e.id, e.title]));
  return [
    ...(data.earnings ?? []).map((entry): Activity => {
      const base = { date: entry.earned_at, points: entry.xp };
      switch (entry.kind) {
        case 'report':
          return {
            ...base,
            kind: 'Verified reports',
            title: reports.get(entry.source) || tr('Verified report'),
          };
        case 'checkin':
          return {
            ...base,
            kind: 'Event check-ins',
            title: events.get(entry.source) || tr('Event check-in'),
          };
        case 'support':
          return { ...base, kind: 'Community support', title: tr('Support 3 community posts') };
        default:
          return {
            ...base,
            kind: 'Learning',
            title: tr(entry.kind === 'sorting' ? 'Sorting quiz' : 'Green living guide'),
          };
      }
    }),
    ...data.claims.map((r) => ({
      kind: 'Rewards' as const,
      claimId: r.id,
      title: tr('Class reward'),
      date: r.claimed_at,
      points: -r.cost,
    })),
  ].sort((a, b) => b.date.localeCompare(a.date));
}
export const levels = [
  ['Seedling', 0],
  ['Sprout', 100],
  ['Green Friend', 500],
  ['Eco Guardian', 1500],
  ['Planet Protector', 3000],
  ['Ocean Hero', 7000],
] as const;
export function levelFor(xp: number) {
  const index = levels.reduce((last, level, i) => (xp >= level[1] ? i : last), 0);
  const start = levels[index][1];
  const next = levels[index + 1];
  return {
    number: index + 1,
    fraction: next ? Math.max(0, Math.min(1, (xp - start) / (next[1] - start))) : 1,
    name: levels[index][0],
    start,
    next: next?.[0],
    target: next?.[1],
    remaining: next ? Math.max(0, next[1] - xp) : 0,
  };
}
export function dayStreak(
  activities: ReadonlyArray<Pick<Activity, 'points' | 'date'>>,
  today = new Date(),
) {
  const days = new Set(activities.filter((x) => x.points > 0).map((x) => missionDay(new Date(x.date))));
  const day = new Date(missionDay(today) + 'T12:00:00+07:00');
  if (!days.has(missionDay(day))) day.setUTCDate(day.getUTCDate() - 1);
  let count = 0;
  while (days.has(missionDay(day))) {
    count++;
    day.setUTCDate(day.getUTCDate() - 1);
  }
  return count;
}
