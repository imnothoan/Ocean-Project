import { expect, it } from 'vitest';
import { focusKey, ProjectReads, scopeFor, type Scope } from '../src/features/design/projectReads';

it('loads only the application for lessons and rechecks approval on the journey and status screens', () => {
  const reads = new ProjectReads();
  for (const screen of ['1335:4425', '1335:4572', '1335:4756'] as const) {
    expect(reads.needed(scopeFor[screen], false)).toEqual(['applications']);
  }
  reads.remember('applications', 'volunteerApplications');
  expect(reads.needed(scopeFor['1335:4572'], false)).toEqual([]);
  for (const screen of ['1335:4104', '1335:4216', '230:2075'] as const) {
    expect(reads.needed(scopeFor[screen], !!focusKey(screen))).toContain('applications');
  }
});

it('reuses an image requested at session start and drops any late download after an edit', async () => {
  const reads = new ProjectReads();
  let requests = 0;
  const thumbnail = () => 'avatar' + ++requests;
  reads.warm('avatarUrl', thumbnail);
  expect(await reads.read('avatarUrl', 'profile', thumbnail)).toBe('avatar1');
  expect(await reads.read('avatarUrl', 'community', thumbnail)).toBe('avatar1');
  expect(await reads.read('avatarUrl', 'eventTeam', thumbnail, true)).toBe('avatar1');
  reads.remember('avatarUrl', 'profile');
  reads.invalidate('avatarUrl');
  const old = reads.read('avatarUrl', 'editProfile', thumbnail);
  reads.invalidate('avatarUrl');
  await old;
  expect(await reads.read('avatarUrl', 'profile', thumbnail)).toBe('avatar3');
  expect(await new ProjectReads().read('avatarUrl', 'profile', thumbnail)).toBe('avatar4');
});

it('shows a prepared profile on the first frame without consuming or sharing it across sessions', async () => {
  const reads = new ProjectReads();
  await reads.read('avatarUrl', 'profile', () => 'my-photo');
  await reads.read('points', 'profile', () => 0);
  await reads.read('items', 'community', () => []);
  expect(reads.readyFor('profile', false)).toEqual({ avatarUrl: 'my-photo', points: 0, hasPoints: true });
  expect(reads.readyFor('community', false)).toEqual({ avatarUrl: 'my-photo', items: [] });
  expect(reads.readyFor('profile', true)).toEqual({ avatarUrl: 'my-photo' });
  expect(reads.readyFor('map', false)).toBeUndefined();
  expect(reads.readyFor('profile', false, Date.now() + 181000)).toBeUndefined();
  expect(new ProjectReads().readyFor('profile', false)).toBeUndefined();
  reads.remember('points', 'profile');
  reads.invalidate('avatarUrl');
  expect(reads.readyFor('profile', false)).toBeUndefined();
});

it('does not reuse a failed warm-up or stale approval when entering a review screen', async () => {
  const reads = new ProjectReads();
  reads.warm('profile', () => Promise.reject(new Error('offline')));
  await new Promise(resolve => setTimeout(resolve, 0));
  expect(await reads.read('profile', 'editProfile', () => 'online')).toBe('online');
  await reads.read('registrations', 'events', () => 'pending');
  expect(await reads.read('registrations', 'myEvents', () => 'approved', true)).toBe('approved');
});

it('never uses a prefetched upcoming list as the full attendance history', async () => {
  const reads = new ProjectReads();
  reads.warm('events', () => ['next']);
  await reads.read('events', 'eventsHome', () => ['unexpected']);
  expect(reads.readyFor('eventsHome', false)).toEqual({ events: ['next'] });
  expect(reads.readyFor('history', false)).toBeUndefined();
  expect(await reads.read('events', 'history', () => ['past', 'next'])).toEqual(['past', 'next']);
  expect(reads.readyFor('eventsHome', false)).toBeUndefined();
});

it('does not fetch community, XP and private history just to open Events or select a report type', () => {
  const reads = new ProjectReads();
  expect(reads.needed(scopeFor['258:426'], false)).toEqual(['notifications', 'events', 'participantCounts', 'openFundraisers']);
  expect(reads.needed(scopeFor['230:1093'], false)).toEqual(['notifications']);
  expect(reads.needed(scopeFor['666:3592'], false)).not.toContain('items');
  expect(reads.needed(scopeFor['101:2769'], false)).not.toContain('reports');
});

it('reuses successful reads briefly without confusing upcoming events with history', () => {
  const reads = new ProjectReads();
  function enter(scope: Scope) {
    const keys = reads.needed(scope, false, 1000);
    keys.forEach(key => reads.remember(key, scope, 1000));
    return keys;
  }
  enter('map');
  expect(enter('eventsHome')).toEqual(['participantCounts', 'openFundraisers']);
  expect(enter('profile')).toContain('myImpact');
  expect(enter('history')).toContain('events');
  expect(enter('map')).toEqual([]);
  expect(enter('eventsHome')).toEqual([]);
  expect(reads.needed('eventsHome', false, 14000)).toContain('events');
  expect(new ProjectReads().needed('map', false, 1001)).toContain('reports');
});

it('keeps unrelated data and photos on a write while refreshing counters on other tabs', () => {
  const reads = new ProjectReads();
  function enter(scope: Scope) {
    const keys = reads.needed(scope, false);
    keys.forEach(key => reads.remember(key, scope));
    return keys;
  }
  enter('profile');
  enter('map');
  enter('community');
  enter('guides');
  reads.afterWrite('bookmark');
  expect(enter('guides')).toEqual(['saved']);
  expect(enter('profile')).toEqual(['badgeMetrics']);
  reads.afterWrite('reports');
  expect(enter('map')).toEqual(['notifications', 'sharedPins', 'reports']);
  expect(enter('community')).toEqual([]);
  expect(enter('profile')).toEqual(['earnings', 'points', 'badgeMetrics']);
  reads.afterWrite('attendance');
  expect(enter('eventCertificate')).toEqual(['events', 'registrations', 'checkins']);
  expect(enter('profile')).toEqual(['earnings', 'points', 'myImpact', 'badgeMetrics', 'notifications']);
  reads.afterWrite('recap');
  expect(enter('profile')).toContain('myImpact');
  reads.afterWrite('inbox');
  expect(enter('community')).toEqual(['notifications']);
  reads.invalidate();
  expect(enter('profile')).toContain('avatarUrl');
});

it('refreshes the admin overview immediately after a decision, event change or city switch', () => {
  const reads = new ProjectReads();
  const scope = scopeFor['692:477'];
  for (const change of ['reports', 'roster', 'event', 'recap', 'adminCity'] as const) {
    reads.remember('adminOverview', scope, 1000);
    reads.afterWrite('bookmark');
    expect(reads.needed(scope, false, 1001)).toEqual([]);
    reads.afterWrite(change);
    expect(reads.needed(scope, false, 1002)).toEqual(['adminOverview']);
  }
});

it('keeps event membership checks without opening unrelated campaign, recap or profile reads', () => {
  const reads = new ProjectReads();
  const entry = (id: keyof typeof scopeFor) => reads.needed(scopeFor[id], !!focusKey(id));
  expect(entry('258:842')).toEqual(['events']);
  expect(entry('258:1078')).toEqual(['events', 'registrations']);
  expect(entry('258:978')).toEqual(['events', 'checkins', 'avatarUrl']);
  expect(entry('258:1177')).toEqual(['events', 'registrations', 'checkins']);
  expect(entry('1356:347')).toContain('registrations');
  expect(entry('564:441')).toEqual(['events']);
  expect(entry('258:1226')).toEqual([]);
  expect(entry('564:290')).toContain('checkinCounts');
});

it('rechecks approvals on focus and updates XP, failed resources and explicit refreshes', () => {
  const reads = new ProjectReads();
  const pending = reads.needed('events', false);
  pending.filter(key => key !== 'profile').forEach(key => reads.remember(key, 'events'));
  expect(reads.needed('events', false)).toEqual(['profile']);
  expect(reads.needed('events', !!focusKey('258:735'))).toContain('registrations');
  reads.remember('earnings', 'profile');
  reads.invalidate('earnings');
  expect(reads.needed('missions', false)).toContain('earnings');
  reads.invalidate();
  expect(reads.needed('events', false)).toEqual(pending);
});

it('shares pending requests between tabs but separates sessions, mutations and event scopes', async () => {
  const reads = new ProjectReads();
  let requests = 0;
  const send = () => ++requests;
  const first = reads.read('reports', 'map', send);
  const second = reads.read('reports', 'profile', send);
  reads.invalidate('reports');
  const fresh = reads.read('reports', 'profile', send);
  const other = new ProjectReads().read('reports', 'map', send);
  expect(await Promise.all([first, second, fresh, other])).toEqual([1, 1, 2, 3]);
  const next = await Promise.all([reads.read('events', 'map', send), reads.read('events', 'profile', send)]);
  expect(next).toEqual([4, 5]);
});
