import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api, qs, type Session } from '../../lib/api';
import {
  loadReports,
  loadNotifications,
  loadImpactMetrics,
  type EventRecap,
  type OceanReport,
  type OceanEvent,
  type OceanNotification,
  type ImpactMetric,
} from '../../lib/services';
import { fetchFeed, fetchProfile, emptyProfile, type CommunityItem, type Post, type Profile } from './data';
import type { VolunteerApplication } from './volunteer';
import type { Registration } from './events';
import type { BadgeMetrics } from './badges';
import type { CoastalObservation, SharedPin } from './mapResults';
import type { Pledge } from './donations';
import { result } from './workflow';
import { missionDay, missionTimeZone, type XpEntry } from './activity';
import { updatedFeed, type DiscussionUpdate, type ApplyDiscussion } from './discussionChanges';
import { readAvatar } from '../../lib/storage';
import type { AdminOverviewData } from './adminOverviewData';
import { ProjectReads, upcomingOnly, type Change, type Resource, type Scope } from './projectReads';
import { readOverview } from './adminCity';
import { loadOpenFundraisers, type OpenFundraiser } from './fundraiserApi';

export type Campaign = {
  id: string;
  name: string;
  category: string;
  name_vi?: string | null;
  description_vi?: string | null;
  goal_usd: number | null;
  image_key: string | null;
  description: string;
  organizer: string;
  cover_url: string | null;
};
/** One of the signed-in member's own event donations (GET /api/events/donations/mine). */
export type MyDonation = {
  id: string;
  event_id: string;
  event_title: string;
  event_location: string;
  amount_vnd: number;
  status: 'pending' | 'confirmed' | 'rejected';
  transfer_code: string;
  created_at: string;
};
export type Attendance = { id: string; event_id: string; created_at: string };
export type FeedStatus = 'loading' | 'error' | 'ready';
export type SaveTraining = (lesson: number, answers?: number[]) => Promise<number>;
export type ApplyReportUpdate = (
  report: Pick<OceanReport, 'id' | 'status'>,
  patch: Pick<OceanReport, 'status'> | Pick<OceanReport, 'title' | 'details' | 'location'>,
) => void;
export type ProjectData = {
  sharedPins: SharedPin[];
  observations: CoastalObservation[];
  badgeMetrics: BadgeMetrics | null;
  campaigns: Campaign[];
  avatarUrl: string;
  participantCounts: Record<string, number>;
  packingCounts: Record<string, number>;
  checkinCounts: Record<string, number>;
  supportedToday: number;
  points: number;
  earnings: XpEntry[] | null;
  myImpact: { count: number; readings: Pick<ImpactMetric, 'metric_date' | 'total_kg'>[] } | null;
  hasProfile: boolean;
  hasPoints: boolean;
  saved: string[];
  items: CommunityItem[];
  profile: Profile;
  reports: OceanReport[];
  events: OceanEvent[];
  registrations: Registration[];
  checkins: Attendance[];
  notifications: OceanNotification[];
  pledges: Pledge[];
  myDonations: MyDonation[] | null;
  openFundraisers: OpenFundraiser[];
  metrics: ImpactMetric[];
  applications: VolunteerApplication[];
  recaps: EventRecap[];
  learning: { activity: string; completed_at: string }[];
  claims: { id: string; cost: number; claimed_at: string }[];
  adminOverview: AdminOverviewData | null;
};
const empty: ProjectData = {
  sharedPins: [],
  observations: [],
  badgeMetrics: null,
  campaigns: [],
  avatarUrl: '',
  participantCounts: {},
  packingCounts: {},
  checkinCounts: {},
  supportedToday: 0,
  points: 0,
  earnings: null,
  myImpact: null,
  hasProfile: false,
  hasPoints: false,
  saved: [],
  items: [],
  profile: emptyProfile,
  reports: [],
  events: [],
  registrations: [],
  notifications: [],
  pledges: [],
  myDonations: null,
  openFundraisers: [],
  metrics: [],
  checkins: [],
  applications: [],
  recaps: [],
  learning: [],
  claims: [],
  adminOverview: null,
};

function projectReaders(session: Session | null, scope: Scope) {
  const uid = session?.user.id;
  const now = new Date().toISOString();
  const today = new Date(missionDay(new Date(now)) + 'T00:00:00+07:00');
  return {
    notifications: () => uid ? loadNotifications().then(result) : [],
    profile: () => fetchProfile(session),
    avatarUrl: () => uid ? readAvatar(uid) : '',
    items: () => fetchFeed(session),
    observations: () => api.get<CoastalObservation[]>('/api/map/observations').then(result),
    sharedPins: () => api.get<SharedPin[]>('/api/map/pins').then(result),
    events: () => api.get<OceanEvent[]>(`/api/events${upcomingOnly(scope) ? '' : '?scope=all'}`).then(result),
    reports: () => uid ? loadReports().then(result) : [],
    myImpact: () => uid ? api.get<NonNullable<ProjectData['myImpact']>>('/api/events/my-impact').then(result) : null,
    badgeMetrics: () => uid
      ? api.get<BadgeMetrics>(`/api/gamification/badges${qs({ zone: missionTimeZone })}`).then(result)
      : null,
    supportedToday: () => uid
      ? api.get<{ count: number }>(`/api/community/supported${qs({ since: today.toISOString() })}`)
          .then((r) => result(r)?.count ?? 0)
      : 0,
    checkins: () => uid ? api.get<Attendance[]>('/api/events/checkins').then(result) : [],
    earnings: () => uid ? api.get<XpEntry[]>('/api/gamification/xp').then(result) : [],
    points: () => uid
      ? api.get<{ points: number }>('/api/gamification/points').then((r) => result(r)?.points ?? 0)
      : 0,
    saved: () => uid ? api.get<string[]>('/api/learning/saved').then(result) : [],
    recaps: () => api.get<EventRecap[]>('/api/events/recaps').then(result),
    claims: () => uid ? api.get<ProjectData['claims']>('/api/gamification/claims').then(result) : [],
    campaigns: () => api.get<Campaign[]>('/api/donations/campaigns').then(result),
    // Ranking input only: stay quiet if the counts function has not been deployed yet.
    participantCounts: () => api.get<Array<{ event_id: string; participants: number }>>('/api/events/participant-counts')
      .then((r) => Object.fromEntries((result(r) ?? []).map((row) => [row.event_id, row.participants])))
      .catch(() => ({})),
    // Organizer view only; quiet if the function has not been deployed yet.
    checkinCounts: () => uid
      ? api.get<Array<{ event_id: string; checked_in: number }>>('/api/events/checkin-counts')
          .then((r) => Object.fromEntries((result(r) ?? []).map((row) => [row.event_id, row.checked_in])))
          .catch(() => ({}))
      : {},
    metrics: () => loadImpactMetrics().then(result),
    packingCounts: () => uid ? api.get<Record<string, number>>('/api/events/packing-counts').then(result) : {},
    registrations: () => uid ? api.get<Registration[]>('/api/events/registrations').then(result) : [],
    pledges: () => uid ? api.get<Pledge[]>('/api/donations/pledges').then(result) : [],
    openFundraisers: () => loadOpenFundraisers().then(result),
    myDonations: () => uid ? api.get<MyDonation[]>('/api/events/donations/mine').then(result) : [],
    applications: () => uid ? api.get<VolunteerApplication[]>('/api/volunteers/applications').then(result) : [],
    learning: () => uid ? api.get<ProjectData['learning']>('/api/learning/progress').then(result) : [],
    // Waits for the remembered place, so the first read is already for the right city.
    // readOverview records loading/failure per place for the Q-36 chip.
    adminOverview: () => uid
      ? readOverview((query, signal) => api.get<AdminOverviewData>('/api/impact/admin-overview' + query, signal).then(result))
      : null,
  } satisfies Record<Resource, () => unknown>;
}

export function useProjectData(
  session: Session | null,
  ready: boolean,
  scope: Scope,
  focus: string,
  feedQuery: string,
) {
  const uid = session?.user.id;
  const role = session?.user.app_metadata?.role;
  const identity = (uid ?? 'guest') + ':' + (role ?? '');
  const recent = useMemo(() => new ProjectReads(), [uid, role]);
  const [snapshot, setSnapshot] = useState<{
    identity?: string;
    data: ProjectData;
    error: string;
  }>({ data: empty, error: '' });
  // Keep the current home feed available on back from a group or post.
  const reading = useRef(new Set<{ identity: string; query?: string; changes: DiscussionUpdate[] }>());
  const feedKey = identity + feedQuery;
  const [focusedFeed, setFocusedFeed] = useState<{ key: string; items?: CommunityItem[]; error: string }>();
  const [reload, setReload] = useState(0);
  const [loading, setLoading] = useState(true);
  const readVersion = useRef(0);
  const previousFocus = useRef('');
  useEffect(() => {
    if (!ready || !uid) return;
    const readers = projectReaders(session, 'profile');
    recent.warm('avatarUrl', readers.avatarUrl);
    recent.warm('profile', readers.profile);
  }, [ready, uid, recent]);
  useEffect(() => {
    // Cancel speculative work as soon as the member opens a form, post or
    // conversation. In particular, a like/reply should not start an XP read.
    if (!ready || !['map', 'eventsHome', 'organizer', 'profile'].includes(scope)) return;
    const readers = projectReaders(session, scope);
    const xp = !uid || scope === 'profile' ? undefined : setTimeout(() => {
      recent.warm('earnings', readers.earnings);
      recent.warm('points', readers.points);
    }, 850);
    // Profile no longer downloads every event. Let its foreground reads
    // start first, then prepare the two neighboring destinations in order.
    const feed = setTimeout(() => recent.warm('items', readers.items), scope === 'profile' ? 280 : 1500);
    const events = scope === 'profile' && uid ? setTimeout(() => {
      recent.warm('events', projectReaders(session, 'eventsHome').events);
    }, 520) : undefined;
    return () => {
      clearTimeout(xp);
      clearTimeout(feed);
      clearTimeout(events);
    };
  }, [ready, uid, recent, scope]);
  const refresh = useCallback((change?: Change) => {
    if (change) recent.afterWrite(change);
    else recent.invalidate();
    readVersion.current++;
    setReload((r) => r + 1);
  }, [recent]);
  const saveTraining: SaveTraining = useCallback(async (lesson, answers) => {
    const response = result(await api.post<{ result: number }>('/api/volunteers/training', { lesson, answers }));
    const saved = response?.result;
    if (saved == null || !Number.isInteger(saved) || saved < (answers ? 0 : lesson) || saved > (answers ? 10 : 3))
      throw new Error('Could not save training progress.');
    // The RPC returns the completed lesson count or this attempt's score.
    // Publish it before the next tap and retain the best score, as Postgres does.
    readVersion.current++;
    recent.invalidate('applications');
    recent.remember('applications', 'volunteerApplications');
    setSnapshot(previous => {
      if (previous.identity !== identity) return previous;
      const applications = previous.data.applications.map(application => {
        if (application.user_id !== uid || application.status !== 'approved') return application;
        return answers
          ? { ...application, quiz_score: Math.max(application.quiz_score ?? 0, saved) }
          : { ...application, lessons: Math.max(application.lessons, saved) };
      });
      return { ...previous, data: { ...previous.data, applications } };
    });
    setReload(r => r + 1);
    return saved;
  }, [uid, identity, recent]);
  const applyProfile = useCallback((profile: Profile, avatarUrl?: string) => {
    // Acknowledged writes already carry the updated profile and new thumbnail.
    // An older request completing late must not put the old photo back.
    readVersion.current++;
    recent.invalidate('profile', 'items');
    recent.remember('profile', 'profile');
    if (avatarUrl !== undefined) {
      recent.invalidate('avatarUrl');
      recent.remember('avatarUrl', 'profile');
    }
    setSnapshot(old => old.identity !== identity ? old : {
      ...old,
      error: '',
      data: { ...old.data, profile, hasProfile: true, avatarUrl: avatarUrl ?? old.data.avatarUrl },
    });
    setReload(r => r + 1);
  }, [recent, identity]);
  const showPublishedPost = useCallback((post: Post, author: Profile) => {
    if (!uid || post.author_id !== uid) return;
    setSnapshot(previous => {
      if (previous.identity !== identity) return previous;
      const existing = previous.data.items.find(item => item.post.id === post.id);
      const item = existing ?? { post, profile: author, likes: 0, liked: false, comments: [] };
      const items = [item, ...previous.data.items.filter(other => other.post.id !== post.id)];
      return { ...previous, data: { ...previous.data, items } };
    });
    // The API already returned the post. Reconcile only its feed and refresh XP on next use.
    recent.invalidate('items', 'earnings', 'badgeMetrics', 'points', 'supportedToday');
    readVersion.current++;
    setReload((r) => r + 1);
  }, [uid, identity, recent]);
  useEffect(() => {
    if (!ready || !uid) return;
    const midnight = Date.parse(missionDay(new Date()) + 'T00:00:00+07:00') + 86400000;
    const timer = setTimeout(refresh, Math.max(1, midnight - Date.now() + 100));
    return () => clearTimeout(timer);
  }, [ready, uid, reload, refresh]);
  const applyDiscussion: ApplyDiscussion = useCallback((postId, change) => {
    if (!uid) return;
    const update = { postId, change };
    const applies = (query?: string) => !query || change.type !== 'repost' ||
      (!!change.item.post.group_id && query === qs({ group: change.item.post.group_id }));
    for (const read of reading.current) {
      if (read.identity === identity && applies(read.query)) read.changes.push(update);
    }
    setSnapshot(previous => {
      if (previous.identity !== identity) return previous;
      const items = updatedFeed(previous.data.items, update);
      if (items === previous.data.items) return previous;
      return { ...previous, data: { ...previous.data, items } };
    });
    setFocusedFeed(previous => previous?.key.startsWith(identity + '?') && previous.items && applies(previous.key.slice(identity.length))
      ? { ...previous, items: updatedFeed(previous.items, update) }
      : previous);
    recent.invalidate('earnings', 'badgeMetrics', 'points', 'supportedToday');
  }, [uid, identity, recent]);
  const applyReportUpdate: ApplyReportUpdate = useCallback((report, patch) => {
    // A member can reopen the editor before the list read completes.
    // Apply only the acknowledged fields and retain evidence and follow-ups.
    setSnapshot((old) => {
      if (old.identity !== identity) return old;
      const reports = old.data.reports.map((row) =>
        row.id === report.id && row.status === report.status ? { ...row, ...patch } : row,
      );
      return { ...old, data: { ...old.data, reports } };
    });
    refresh('reports');
  }, [identity, refresh]);
  useEffect(() => {
    if (!ready) return;
    let active = true;
    const read = { identity, changes: [] as DiscussionUpdate[] };
    reading.current.add(read);
    const version = readVersion.current;
    const current = () => active && readVersion.current === version;
    const entering = !!focus && previousFocus.current !== focus;
    previousFocus.current = focus;
    const keys = recent.needed(scope, entering);
    const readers = projectReaders(session, scope);
    const auxiliary = (key: Resource) => key === 'avatarUrl' ||
      (key === 'notifications' && scope !== 'inbox' && scope !== 'volunteerNotices') ||
      (scope === 'profile' && key === 'badgeMetrics');
    const main = keys.filter(key => !auxiliary(key));
    const warmed = recent.readyFor(scope, entering);
    // A cached screen stays interactive during a background revalidation.
    // Approval, check-in and review screens still wait for authoritative status.
    setLoading(main.some(key => warmed?.[key] === undefined && (!!focus || !recent.hasValue(key))));
    let flush: ReturnType<typeof setTimeout> | undefined;
    async function load() {
      let values: Partial<ProjectData> = {};
      let error = '';
      // Publish independently useful data together once per short burst. Keep
      // related status/capacity and impact records together for consistency.
      function publish(done: boolean) {
        if (flush) clearTimeout(flush);
        flush = undefined;
        if (!current()) return;
        const patch = values;
        values = {};
        const fields = Object.keys(patch) as Resource[];
        if (!done && !fields.length) return;
        for (const key of fields) recent.remember(key, scope);
        if (patch.profile) patch.hasProfile = true;
        if (patch.points !== undefined) patch.hasPoints = true;
        if (patch.items) patch.items = read.changes.reduce(updatedFeed, patch.items);
        setSnapshot(old => {
          if (old.identity === identity && !fields.length && old.error === error) return old;
          const previous = old.identity === identity ? old.data : empty;
          return { identity, data: { ...previous, ...patch }, error };
        });
      }
      const together: Partial<ProjectData> = {};
      async function readKey(key: Resource) {
        try {
          const value = await recent.read(key, scope, readers[key], entering);
          if (!current()) return;
          const early = auxiliary(key) || key === 'items' || key === 'profile' ||
            (scope === 'profile' && (key === 'earnings' || key === 'points')) ||
            scope === 'map' || scope === 'eventsHome';
          Object.assign(early ? values : together, { [key]: value ?? empty[key] });
          if (early && !flush) flush = setTimeout(() => publish(false), 20);
        } catch (e) {
          error ||= e instanceof Error ? e.message : 'Không thể tải dữ liệu.';
        }
      }
      // Enqueue content first on phones with a small connection pool.
      const primary = Promise.all(main.map(readKey));
      const secondary = Promise.all(keys.filter(auxiliary).map(readKey));
      await primary;
      if (!current()) return;
      Object.assign(values, together);
      publish(true);
      setLoading(false);
      await secondary;
      if (current() && (Object.keys(values).length || error)) publish(true);
    }
    void load().finally(() => reading.current.delete(read));
    return () => {
      active = false;
      if (flush) clearTimeout(flush);
      reading.current.delete(read);
    };
  }, [identity, recent, reload, scope, focus, ready]);
  useEffect(() => {
    if (!ready || !feedQuery) return;
    let active = true;
    const read = { identity, query: feedQuery, changes: [] as DiscussionUpdate[] };
    reading.current.add(read);
    const version = readVersion.current;
    const current = () => active && readVersion.current === version;
    fetchFeed(session, feedQuery).then(items => {
      if (current()) setFocusedFeed({ key: feedKey, items: read.changes.reduce(updatedFeed, items), error: '' });
    }).catch(e => {
      if (current()) setFocusedFeed(old => ({
        key: feedKey, items: old?.key === feedKey ? old.items : undefined,
        error: e?.message || 'Không thể tải dữ liệu.',
      }));
    }).finally(() => reading.current.delete(read));
    return () => {
      active = false;
      reading.current.delete(read);
    };
  }, [feedKey, feedQuery, reload, ready, session]);
  const own = snapshot.identity === identity;
  const previous = own ? snapshot.data : empty;
  const warmed = ready && recent.readyFor(scope, !!focus);
  const base = warmed ? { ...previous, ...warmed } : previous;
  const selected = feedQuery && focusedFeed?.key === feedKey ? focusedFeed : undefined;
  const data = selected?.items ? { ...base, items: selected.items } : base;
  const feedStatus: FeedStatus = selected?.error ? 'error' : feedQuery && !selected ? 'loading' : 'ready';
  return { data, homeItems: base.items, error: own ? snapshot.error : '', refresh, loading, feedStatus, applyReportUpdate, applyDiscussion, showPublishedPost, applyProfile, saveTraining };
}
