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
import { storage } from '../../lib/storage';
import { ProjectReads, upcomingOnly, type Resource, type Scope } from './projectReads';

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
export type Attendance = { id: string; event_id: string; created_at: string };
export type FeedStatus = 'loading' | 'error' | 'ready';
export type ApplyReportStatus = (report: Pick<OceanReport, 'id' | 'status'>, next: OceanReport['status']) => void;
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
  hasCleanupReadings: boolean;
  hasProfile: boolean;
  saved: string[];
  items: CommunityItem[];
  profile: Profile;
  reports: OceanReport[];
  events: OceanEvent[];
  registrations: Registration[];
  checkins: Attendance[];
  notifications: OceanNotification[];
  pledges: Pledge[];
  metrics: ImpactMetric[];
  applications: VolunteerApplication[];
  recaps: EventRecap[];
  learning: { activity: string; completed_at: string }[];
  claims: { id: string; cost: number; claimed_at: string }[];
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
  hasCleanupReadings: false,
  hasProfile: false,
  saved: [],
  items: [],
  profile: emptyProfile,
  reports: [],
  events: [],
  registrations: [],
  notifications: [],
  pledges: [],
  metrics: [],
  checkins: [],
  applications: [],
  recaps: [],
  learning: [],
  claims: [],
};

function projectReaders(session: Session | null, scope: Scope) {
  const uid = session?.user.id;
  async function ownAvatar() {
    if (!uid) return '';
    const bucket = storage.from('profile-photos');
    const files = result(await bucket.list(uid, { search: 'avatar' }));
    const file = files?.find((row) => row.name === 'avatar');
    if (!file) return '';
    const signed = result(await bucket.createSignedUrl(uid + '/avatar', 3600));
    return signed!.signedUrl + '&v=' + encodeURIComponent(file.updated_at || file.id || '');
  }
  const now = new Date().toISOString();
  const today = new Date(missionDay(new Date(now)) + 'T00:00:00+07:00');
  return {
    notifications: () => uid ? loadNotifications().then(result) : [],
    profile: () => fetchProfile(session),
    avatarUrl: ownAvatar,
    items: () => fetchFeed(session),
    observations: () => api.get<CoastalObservation[]>('/api/map/observations').then(result),
    sharedPins: () => api.get<SharedPin[]>('/api/map/pins').then(result),
    events: () => api.get<OceanEvent[]>(`/api/events${upcomingOnly(scope) ? '' : '?scope=all'}`).then(result),
    reports: () => uid ? loadReports().then(result) : [],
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
    applications: () => uid ? api.get<VolunteerApplication[]>('/api/volunteers/applications').then(result) : [],
    learning: () => uid ? api.get<ProjectData['learning']>('/api/learning/progress').then(result) : [],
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
  const identity = uid ?? 'guest';
  const role = session?.user.app_metadata?.role;
  const recent = useMemo(() => new ProjectReads(), [uid, role]);
  const [snapshot, setSnapshot] = useState<{
    uid?: string;
    data: ProjectData;
    error: string;
  }>({ data: empty, error: '' });
  // Keep the current home feed available on back from a group or post.
  const reading = useRef(new Set<{ uid?: string; query?: string; changes: DiscussionUpdate[] }>());
  const feedKey = identity + feedQuery;
  const [focusedFeed, setFocusedFeed] = useState<{ key: string; items?: CommunityItem[]; error: string }>();
  const [reload, setReload] = useState(0);
  const [loading, setLoading] = useState(true);
  const readVersion = useRef(0);
  const refresh = useCallback(() => {
    recent.invalidate();
    readVersion.current++;
    setReload((r) => r + 1);
  }, [recent]);
  const showPublishedPost = useCallback((post: Post, author: Profile) => {
    if (!uid || post.author_id !== uid) return;
    setSnapshot(previous => {
      if (previous.uid !== uid) return previous;
      const existing = previous.data.items.find(item => item.post.id === post.id);
      const item = existing ?? { post, profile: author, likes: 0, liked: false, comments: [] };
      const items = [item, ...previous.data.items.filter(other => other.post.id !== post.id)];
      return { ...previous, data: { ...previous.data, items } };
    });
    // The API already returned the post. Reconcile only its feed and refresh XP on next use.
    recent.invalidate('items', 'earnings', 'badgeMetrics', 'points', 'supportedToday');
    readVersion.current++;
    setReload((r) => r + 1);
  }, [uid, recent]);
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
      if (read.uid === uid && applies(read.query)) read.changes.push(update);
    }
    setSnapshot(previous => {
      if (previous.uid !== uid) return previous;
      const items = updatedFeed(previous.data.items, update);
      if (items === previous.data.items) return previous;
      return { ...previous, data: { ...previous.data, items } };
    });
    setFocusedFeed(previous => previous?.key.startsWith(uid + '?') && previous.items && applies(previous.key.slice(uid.length))
      ? { ...previous, items: updatedFeed(previous.items, update) }
      : previous);
    recent.invalidate('earnings', 'badgeMetrics', 'points', 'supportedToday');
  }, [uid, recent]);
  const applyReportStatus: ApplyReportStatus = useCallback((report, next) => {
    // The write has been acknowledged. Keep that decision visible while the queue reloads.
    setSnapshot((old) => {
      if (old.uid !== uid) return old;
      const reports = old.data.reports.map((row) =>
        row.id === report.id && row.status === report.status ? { ...row, status: next } : row,
      );
      return { ...old, data: { ...old.data, reports } };
    });
    refresh();
  }, [uid, refresh]);
  useEffect(() => {
    if (!ready) return;
    let active = true;
    const read = { uid, changes: [] as DiscussionUpdate[] };
    reading.current.add(read);
    const version = readVersion.current;
    const current = () => active && readVersion.current === version;
    const keys = recent.needed(scope, !!focus);
    const readers = projectReaders(session, scope);
    if (keys.length) setLoading(true);
    // A slow avatar requires two storage requests. Publish the feed and main
    // screen independently so those requests don't block either interaction.
    async function load() {
      const values: Partial<ProjectData> = {};
      const failed = new Set<Resource>();
      let error = '';
      async function readKey(key: Resource) {
        try {
          const value = await recent.read(key, scope, readers[key]);
          if (!current()) return;
          if (key === 'items' || key === 'avatarUrl') {
            recent.remember(key, scope);
            const field = key === 'items'
              ? { items: read.changes.reduce(updatedFeed, value as CommunityItem[]) }
              : { avatarUrl: value as string };
            setSnapshot(old => ({
              uid,
              data: { ...(old.uid === uid ? old.data : empty), ...field },
              error: old.uid === uid ? old.error : '',
            }));
          } else {
            Object.assign(values, { [key]: value ?? empty[key] });
          }
        } catch (e) {
          failed.add(key);
          error ||= e instanceof Error ? e.message : 'Không thể tải dữ liệu.';
        }
      }
      const avatar = keys.includes('avatarUrl') ? readKey('avatarUrl') : undefined;
      await Promise.all(keys.filter(key => key !== 'avatarUrl').map(readKey));
      if (!current()) return;
      // Only mark a resource fresh when it's actually committed. A tab switch
      // halfway through a batch must not leave empty values marked as loaded.
      for (const key of Object.keys(values) as Resource[]) recent.remember(key, scope);
      if (values.profile) values.hasProfile = true;
      if (scope === 'profile' || scope === 'impact') {
        values.hasCleanupReadings = !failed.has('events') && !failed.has('checkins') && !failed.has('recaps');
      }
      setSnapshot(old => {
        if (old.uid === uid && !keys.length && !old.error) return old;
        const previous = old.uid === uid ? old.data : empty;
        return { uid, data: { ...previous, ...values }, error };
      });
      setLoading(false);
      await avatar;
      if (current() && failed.has('avatarUrl')) setSnapshot(old => ({ ...old, error }));
    }
    void load().finally(() => reading.current.delete(read));
    return () => {
      active = false;
      reading.current.delete(read);
    };
  }, [uid, recent, reload, scope, focus, ready]);
  useEffect(() => {
    if (!ready || !feedQuery) return;
    let active = true;
    const read = { uid, query: feedQuery, changes: [] as DiscussionUpdate[] };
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
  const own = snapshot.uid === uid;
  const base = own ? snapshot.data : empty;
  const selected = feedQuery && focusedFeed?.key === feedKey ? focusedFeed : undefined;
  const data = selected?.items ? { ...base, items: selected.items } : base;
  const feedStatus: FeedStatus = selected?.error ? 'error' : feedQuery && !selected ? 'loading' : 'ready';
  return { data, homeItems: base.items, error: own ? snapshot.error : '', refresh, loading, feedStatus, applyReportStatus, applyDiscussion, showPublishedPost };
}
