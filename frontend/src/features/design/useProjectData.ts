import { useCallback, useEffect, useRef, useState } from 'react';
import type { Session } from '../../lib/api';
import { readAllById } from '../../lib/orderedRows';
import {
  supabase,
  loadReports,
  loadNotifications,
  loadImpactMetrics,
  type EventRecap,
  type OceanReport,
  type OceanEvent,
  type OceanNotification,
  type ImpactMetric,
} from '../../lib/supabase';
import { fetchFeed, fetchProfile, emptyProfile, type CommunityItem, type Profile } from './data';
import type { VolunteerApplication } from './volunteer';
import type { Registration } from './events';
import type { BadgeMetrics } from './badges';
import type { CoastalObservation, SharedPin } from './mapResults';
import type { Pledge } from './donations';
import { result } from './workflow';
import { missionDay, type XpEntry } from './activity';
import { storage } from '../../lib/storage';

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
export type ApplyReportStatus = (report: Pick<OceanReport, 'id' | 'status'>, next: OceanReport['status']) => void;
export type ProjectData = {
  sharedPins: SharedPin[];
  observations: CoastalObservation[];
  badgeMetrics: BadgeMetrics | null;
  campaigns: Campaign[];
  avatarUrl: string;
  postCount: number;
  supportedToday: number;
  points: number;
  earnings: XpEntry[] | null;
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
  postCount: 0,
  supportedToday: 0,
  points: 0,
  earnings: null,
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

async function readProject(session: Session | null, full: boolean) {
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
  const mapQueries = {
    observations: readAllById<CoastalObservation>(() =>
      supabase
        .from('coastal_observations')
        .select('id,kind,title,subtitle,observed_period,latitude,longitude,citation,source_url'),
    ).then((rows) => rows.sort((a, b) => b.observed_period.localeCompare(a.observed_period))),
    sharedPins: readAllById<SharedPin>(() =>
      supabase
        .from('published_map_reports')
        .select('id,category,status,latitude,longitude,observed_on,severity,waste'),
    ).then((rows) => rows.sort((a, b) => b.observed_on.localeCompare(a.observed_on))),
    events: readAllById<OceanEvent>(() => {
      const query = supabase.from('events').select(
        'id,title,description,event_date,location,latitude,longitude,difficulty,capacity,owner_id,category,duration_minutes,preparation,safety,cover_path,ended_at,pledge_campaign_id',
      );
      return full ? query : query.is('ended_at', null).gte('event_date', now);
    }).then((rows) => rows.sort((a, b) => Date.parse(a.event_date) - Date.parse(b.event_date))),
    reports: uid ? loadReports().then(result) : [],
    notifications: uid ? loadNotifications().then(result) : [],
  };
  const queries = full
    ? {
        ...mapQueries,
        campaigns: supabase
          .from('fundraising_campaigns')
          .select('id,name,name_vi,category,goal_usd,description,description_vi,organizer,cover_url,image_key')
          .order('published_at', { ascending: false })
          .then(result),
        badgeMetrics: uid
          ? supabase
              .rpc('ocean_badge_metrics', {
                zone_name: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
              })
              .then(result)
          : null,
        postCount: uid
          ? supabase
              .from('community_posts')
              .select('id', { count: 'exact', head: true })
              .eq('author_id', uid)
              .then((response) => {
                result(response);
                return response.count ?? 0;
              })
          : 0,
        supportedToday: uid
          ? supabase.rpc('supported_posts_since', { day_start: today.toISOString() }).then(result)
          : 0,
        avatarUrl: ownAvatar(),
        items: fetchFeed(session),
        profile: fetchProfile(session),
        metrics: loadImpactMetrics().then(result),
        registrations: uid
          ? readAllById<Registration & { created_at: string }>(() =>
              supabase
                .from('event_registrations')
                .select('id,event_id,owner_id,status,participant_name,volunteer_role,created_at'),
            ).then((rows) => rows.sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at)))
          : [],
        checkins: uid
          ? supabase
              .from('event_checkins')
              .select('id,event_id,created_at')
              .eq('user_id', uid)
              .then(result)
          : [],
        pledges: uid
          ? supabase
              .from('donations')
              .select('id,amount,campaign,campaign_id,donor_name,note,status,created_at')
              .eq('donor_id', uid)
              .order('created_at', { ascending: false })
              .then(result)
          : [],
        earnings: uid ? readAllById<XpEntry>(() => supabase.rpc('my_xp_activity')) : [],
        points: uid
          ? supabase
              .rpc('ocean_points')
              .then(result)
              .then((p) => Number(p) || 0)
          : 0,
        saved: uid
          ? supabase
              .from('saved_guides')
              .select('frame_id')
              .eq('user_id', uid)
              .then(result)
              .then((rows) => (rows ?? []).map((g) => String(g.frame_id)))
          : [],
        applications: uid
          ? supabase
              .from('volunteer_applications')
              .select('*')
              .order('submitted_at', { ascending: false })
              .then(result)
          : [],
        recaps: readAllById<EventRecap>(() =>
          supabase
            .from('event_recaps')
            .select('id,event_id,author_id,body,created_at,total_kg,recyclable_kg,participant_count,restored_area_m2,photo_path'),
        ).then((rows) => rows.sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))),
        learning: uid
          ? supabase
              .from('learning_progress')
              .select('activity,completed_at')
              .eq('user_id', uid)
              .then(result)
          : [],
        claims: uid
          ? supabase.from('reward_claims').select('id,cost,claimed_at').eq('user_id', uid).then(result)
          : [],
      }
    : mapQueries;
  const entries = Object.entries(queries);
  const results = await Promise.allSettled(entries.map(([, query]) => query));
  const values: Partial<ProjectData> = {};
  const errors: string[] = [];
  results.forEach((response, i) => {
    const key = entries[i][0] as keyof ProjectData;
    if (response.status === 'fulfilled') {
      Object.assign(values, { [key]: response.value ?? empty[key] });
    } else {
      errors.push(response.reason?.message || 'Không thể tải dữ liệu.');
    }
  });
  return { values, error: errors[0] || '' };
}

export function useProjectData(
  session: Session | null,
  ready: boolean,
  needsAll: boolean,
) {
  const uid = session?.user.id;
  const identity = uid ?? 'guest';
  const loadedFullFor = useRef('');
  const full = needsAll || loadedFullFor.current === identity;
  const [snapshot, setSnapshot] = useState<{
    uid?: string;
    data: ProjectData;
    error: string;
  }>({ data: empty, error: '' });
  const [reload, setReload] = useState(0);
  const [loading, setLoading] = useState(true);
  const readVersion = useRef(0);
  const refresh = useCallback(() => {
    readVersion.current++;
    setReload((r) => r + 1);
  }, []);
  useEffect(() => {
    if (!ready || !uid) return;
    const midnight = Date.parse(missionDay(new Date()) + 'T00:00:00+07:00') + 86400000;
    const timer = setTimeout(refresh, Math.max(1, midnight - Date.now() + 100));
    return () => clearTimeout(timer);
  }, [ready, uid, reload, refresh]);
  const applyPostLike = useCallback((postId: string, liked: boolean) => {
    setSnapshot(previous => {
      if (!uid || previous.uid !== uid) return previous;
      const items = previous.data.items.map(item =>
        item.post.id === postId && item.liked !== liked
          ? { ...item, liked, likes: Math.max(0, item.likes + (liked ? 1 : -1)) }
          : item,
      );
      return { ...previous, data: { ...previous.data, items } };
    });
    refresh();
  }, [uid, refresh]);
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
    const version = readVersion.current;
    const current = () => active && readVersion.current === version;
    loadedFullFor.current = full ? identity : '';
    setLoading(true);
    readProject(session, full)
      .then(({ values, error }) => {
        if (!current()) return;
        setSnapshot((old) => {
          const previous = old.uid === uid ? old.data : empty;
          return {
            uid,
            data: { ...previous, ...values },
            error,
          };
        });
      })
      .catch((e) => {
        if (current())
          setSnapshot((old) => ({
            uid,
            data: old.uid === uid ? old.data : empty,
            error: e?.message || 'Không thể tải dữ liệu.',
          }));
      })
      .finally(() => {
        if (current()) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [uid, reload, full, ready]);
  const own = snapshot.uid === uid;
  const data = own ? snapshot.data : empty;
  return { data, error: own ? snapshot.error : '', refresh, loading, applyReportStatus, applyPostLike };
}
