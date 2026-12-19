import type { frames } from './frames';
import type { ProjectData } from './useProjectData';

type Frame = keyof typeof frames;
export type Resource = Exclude<keyof ProjectData, 'hasProfile' | 'hasPoints'>;
const activity = ['events', 'reports', 'earnings', 'points', 'claims'] as const;

// Keep the common event actions but only load what each screen displays.
// The team and chat endpoints perform their own authorization checks.
const eventResources = {
  events: ['events', 'registrations', 'checkins', 'recaps', 'profile'],
  eventOnly: ['events'],
  eventMembers: ['events', 'registrations'],
  eventTeam: ['events', 'checkins', 'avatarUrl'],
  eventCertificate: ['events', 'registrations', 'checkins'],
  eventRecap: ['events', 'recaps', 'checkins', 'avatarUrl'],
  eventManage: ['events', 'registrations', 'recaps'],
  eventEdit: ['events'],
  organizer: ['events', 'registrations', 'recaps', 'profile', 'notifications', 'checkinCounts'],
  createEvent: [],
} as const;

export function usesEventActions(scope: Scope) {
  return Object.hasOwn(eventResources, scope);
}

const volunteerResources = {
  volunteerNotices: ['notifications', 'applications'],
  volunteerForm: ['applications', 'reports', 'profile'],
  volunteerReview: ['applications', 'reports'],
  volunteerApplications: ['applications'],
  volunteerJourney: ['applications', 'profile', 'checkins'],
} as const;

export function usesVolunteerActions(scope: Scope) {
  return Object.hasOwn(volunteerResources, scope);
}

// A new frame must explicitly choose what it reads. There is no "load everything" fallback.
const resources = {
  map: ['notifications', 'observations', 'sharedPins', 'events', 'reports'],
  community: ['notifications', 'items', 'profile', 'avatarUrl'],
  eventsHome: ['notifications', 'events', 'participantCounts', 'openFundraisers'],
  fundraisers: ['openFundraisers'],
  myDonations: ['myDonations'],
  calendar: ['events'],
  myEvents: ['events', 'registrations', 'packingCounts'],
  ...eventResources,
  reportForm: ['notifications'],
  reports: ['reports', 'notifications'],
  inbox: ['notifications', 'reports', 'applications'],
  ...volunteerResources,
  pledges: ['campaigns', 'pledges', 'profile', 'notifications'],
  profile: ['profile', 'avatarUrl', 'earnings', 'points', 'myImpact', 'badgeMetrics', 'notifications'],
  editProfile: ['profile', 'avatarUrl'],
  badges: ['badgeMetrics'],
  ranking: ['profile', 'earnings'],
  rewards: ['earnings', 'points', 'claims'],
  history: activity,
  missions: ['earnings', 'reports', 'supportedToday'],
  guides: ['saved', 'learning', 'earnings'],
  impact: [...activity, 'metrics', 'recaps', 'checkins', 'observations', 'sharedPins', 'myDonations'],
  admin: ['profile', 'reports', 'events', 'metrics', 'recaps', 'applications', 'notifications'],
  // The admin dashboard menu only shows the signed-in admin's name and photo.
  adminMenu: ['profile', 'avatarUrl'],
  // Q-36 dashboard: one admin-only endpoint computes every figure on the server.
  adminOverview: ['adminOverview'],
} as const satisfies Record<string, readonly Resource[]>;
export type Scope = keyof typeof resources;

export const scopeFor = {
  '101:2769': 'community', '105:2895': 'community', '115:422': 'community', '115:2686': 'community',
  '119:3037': 'community', '666:2965': 'community', '666:3173': 'community', '666:3366': 'community',
  '666:4125': 'community',
  '666:3592': 'profile',
  '666:4366': 'editProfile',
  '218:2549': 'badges', '670:4529': 'badges',
  '238:299': 'ranking',
  '240:442': 'rewards', '670:4692': 'rewards', '670:5193': 'rewards',
  '263:2756': 'history', '311:1412': 'history',
  '670:5000': 'missions',
  '244:550': 'guides', '263:2582': 'guides', '269:124': 'guides', '272:204': 'guides',
  '274:297': 'guides', '682:5379': 'guides', '682:5569': 'guides', '682:5716': 'guides',
  '258:426': 'eventsHome', '258:516': 'eventsHome',
  '258:614': 'calendar',
  '258:735': 'events', '258:792': 'eventMembers', '258:842': 'eventOnly', '258:906': 'myEvents',
  '258:1078': 'eventMembers', '258:1135': 'eventOnly', '258:1177': 'eventCertificate', '258:1450': 'eventCertificate',
  '258:1500': 'eventOnly', '258:978': 'eventTeam', '1356:3049': 'eventRecap',
  '258:1226': 'createEvent', '258:1279': 'createEvent', '700:264': 'createEvent', '708:684': 'createEvent',
  '258:1389': 'eventManage', '564:290': 'organizer', '564:500': 'organizer', '564:441': 'eventEdit',
  '1356:310': 'eventOnly', '1356:347': 'eventMembers',
  'event-donate': 'events', 'event-donations': 'eventOnly', 'donation-campaigns': 'fundraisers', 'my-event-donations': 'myDonations',
  '311:488': 'impact', '311:1159': 'impact', '311:1280': 'impact', '311:1506': 'impact',
  '311:579': 'impact', '311:716': 'impact', '311:771': 'impact', '311:869': 'impact',
  '311:942': 'impact',
  '1581:1986': 'pledges', '1581:1920': 'pledges', '1581:1860': 'pledges', '1581:1764': 'pledges',
  '1581:1711': 'pledges', '1581:1601': 'pledges', '1581:1655': 'pledges', '1581:1806': 'pledges',
  '1581:1458': 'pledges', '1581:1359': 'pledges', '1581:1516': 'pledges',
  '949:246': 'map', '949:253': 'map', '949:260': 'map', '949:267': 'map',
  '949:276': 'map', '403:2759': 'map', '292:3681': 'map', '292:3312': 'map',
  '292:3829': 'map', '403:2866': 'map', '562:828': 'map', '403:3026': 'map',
  '311:1093': 'map',
  '230:1093': 'reportForm', '230:1285': 'reportForm', '230:1261': 'reportForm', '230:1237': 'reportForm',
  '230:1213': 'reportForm', '230:1333': 'reportForm', '230:1425': 'reportForm', '230:2029': 'reportForm',
  '230:2098': 'reportForm', '230:2121': 'reportForm', '230:1356': 'reportForm',
  '230:1402': 'reports', '1249:216': 'reports', '230:1379': 'reports', '1253:517': 'reports',
  '1253:343': 'reports', '1253:427': 'reports', '292:4022': 'reports', '689:327': 'reports',
  '689:426': 'reports', '692:816': 'reports',
  '230:2052': 'inbox', '230:2075': 'inbox',
  '1358:343': 'volunteerNotices', '605:523': 'volunteerApplications', '614:766': 'volunteerReview',
  '1335:4001': 'volunteerReview', '1335:4104': 'volunteerApplications', '1335:4347': 'volunteerForm',
  '1335:4216': 'volunteerJourney', '1335:4425': 'volunteerApplications',
  '1335:4572': 'volunteerApplications', '1335:4756': 'volunteerApplications',
  '292:4283': 'admin', '292:4198': 'admin', '692:477': 'adminOverview', '722:6967': 'adminMenu',
  'admin-announcement': 'adminMenu',
  'admin-users': 'adminMenu', 'admin-user': 'adminMenu',
} as const satisfies Record<Frame, Scope>;

// Another member or organizer can update these records while a detail screen is open.
const recheck = new Set<Frame>([
  '258:906', '564:290', '1356:347', '258:735', '258:842', '258:978', '258:1078',
  '258:1135', '230:1379', '292:4022', '605:523', '1358:343', '1335:4104', '1335:4216', '230:2075',
]);
export function focusKey(id: Frame) {
  return recheck.has(id) ? id : '';
}
export function upcomingOnly(scope: Scope) {
  return scope === 'map' || scope === 'eventsHome';
}

function refreshOnFocus(key: Resource) {
  return key !== 'avatarUrl' && key !== 'profile' && key !== 'campaigns' && key !== 'observations';
}

function lifetime(key: Resource) {
  if (key === 'avatarUrl' || key === 'observations') return 180_000;
  if (key === 'profile' || key === 'campaigns') return 60_000;
  return 12_000;
}

// The server is authoritative after a write. Expire the affected reads,
// including the counters shown on other tabs, but retain unrelated photos
// and lists. Manual retry and a long background stay still reset everything.
const score = ['earnings', 'points', 'badgeMetrics'] as const;
const attendance = ['checkins', 'checkinCounts', 'myImpact', 'notifications', ...score] as const;
const roster = ['registrations', 'participantCounts', 'notifications', 'badgeMetrics', 'adminOverview'] as const;
const changes = {
  reports: ['reports', 'sharedPins', 'notifications', 'metrics', 'adminOverview', ...score],
  event: ['events', 'openFundraisers', 'recaps', 'packingCounts', 'metrics', ...roster, ...attendance],
  roster,
  attendance,
  recap: ['events', 'recaps', 'metrics', 'myImpact', 'notifications', 'adminOverview', ...score],
  inbox: ['notifications'],
  volunteer: ['applications', 'notifications', 'profile', 'items', ...score],
  community: ['items', 'notifications', 'supportedToday', ...score],
  ranking: ['profile', 'earnings'],
  reward: ['claims', 'points', 'badgeMetrics'],
  bookmark: ['saved', 'badgeMetrics'],
  lesson: ['learning', ...score],
  pledge: ['pledges', 'campaigns', 'notifications', ...score],
  // Q-36 place filter changed: only the overview is read again.
  adminCity: ['adminOverview'],
} as const satisfies Record<string, readonly Resource[]>;
export type Change = keyof typeof changes;
const warmKeys = ['profile', 'avatarUrl', 'earnings', 'points', 'items', 'events'] as const;
type WarmKey = typeof warmKeys[number];

// Keep a small delivery buffer for requests that settle while their tab is
// off screen. Once published, the only copy is in this session's snapshot.
export class ProjectReads {
  private until = new Map<Resource, number>();
  private upcoming = false;
  private pending = new Map<Resource, { upcoming: boolean; promise: Promise<unknown> }>();
  private prepared = new Map<Resource, { value: unknown; until: number; upcoming: boolean }>();

  async read(key: Resource, scope: Scope, request: () => unknown, force = false) {
    const upcoming = key === 'events' && upcomingOnly(scope);
    const running = this.pending.get(key);
    if (running && running.upcoming === upcoming) return running.promise;
    const prepared = this.prepared.get(key);
    if ((!force || !refreshOnFocus(key)) && prepared && prepared.until > Date.now() && prepared.upcoming === upcoming)
      return prepared.value;
    this.prepared.delete(key);
    const promise = Promise.resolve().then(request);
    this.pending.set(key, { upcoming, promise });
    try {
      const value = await promise;
      if (this.pending.get(key)?.promise === promise)
        this.prepared.set(key, { upcoming, value, until: Date.now() + lifetime(key) });
      return value;
    } finally {
      if (this.pending.get(key)?.promise === promise) this.pending.delete(key);
    }
  }

  // Warm the next tab without rendering hidden screens. A failure here is
  // retried on actual entry, where the normal retry UI can be shown.
  warm(key: WarmKey, request: () => unknown) {
    if (this.until.has(key) || this.pending.has(key)) return;
    void this.read(key, key === 'events' ? 'eventsHome' : 'profile', request).catch(() => {});
  }

  // A tab can paint prefetched content on its first frame. Only peek here:
  // a concurrent render may be abandoned before the effect calls remember().
  readyFor(scope: Scope, entering: boolean, now = Date.now()) {
    const keys: readonly Resource[] = resources[scope];
    let patch: Partial<ProjectData> | undefined;
    for (const key of warmKeys) {
      if (!keys.includes(key) || (entering && refreshOnFocus(key))) continue;
      const prepared = this.prepared.get(key);
      if (!prepared || prepared.until <= now || prepared.value == null) continue;
      if (key === 'events' && prepared.upcoming !== upcomingOnly(scope)) continue;
      patch ??= {};
      Object.assign(patch, { [key]: prepared.value });
      if (key === 'profile') patch.hasProfile = true;
      if (key === 'points') patch.hasPoints = true;
    }
    return patch;
  }

  hasValue(key: Resource) {
    return this.until.has(key);
  }

  afterWrite(change: Change) {
    this.invalidate(...changes[change]);
  }

  needed(scope: Scope, revalidate: boolean, now = Date.now()): Resource[] {
    return resources[scope].filter(key => {
      if (key === 'events' && this.upcoming && !upcomingOnly(scope)) return true;
      if (revalidate && refreshOnFocus(key)) return true;
      return (this.until.get(key) ?? 0) <= now;
    });
  }

  remember(key: Resource, scope: Scope, now = Date.now()) {
    if (key === 'events') this.upcoming = upcomingOnly(scope);
    const prepared = this.prepared.get(key);
    this.until.set(key, Math.min(now + lifetime(key), prepared?.until ?? Infinity));
    this.prepared.delete(key);
  }

  invalidate(...keys: Resource[]) {
    if (!keys.length) {
      this.until.clear();
      this.pending.clear();
      this.prepared.clear();
    }
    for (const key of keys) {
      this.until.delete(key);
      this.pending.delete(key);
      this.prepared.delete(key);
    }
  }
}
