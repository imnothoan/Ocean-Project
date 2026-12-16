import { describe, expect, it } from 'vitest';
import { latestVolunteerBirthday, localDateKey, parseLocalDate, eventStart, calendarMonth } from '../src/features/design/eventDates';
import { upcomingEvents } from '../src/features/design/eventFilters';
import { clusterPlaces, neighborhoodRegion } from '../src/features/design/mapClusters';
import { badges, badgeProgress } from '../src/features/design/badges';
import { dayStreak, levelFor } from '../src/features/design/activity';
import { mapItems, visibleMapItems } from '../src/features/design/mapResults';
import { reportCsv, reportHtml } from '../src/features/design/reportFileContent';
import { recoveryProof } from '../src/features/auth/recovery';
import type { OceanReport, OceanEvent } from '../src/lib/services';

describe('screen data', () => {
  it('accepts real civil dates and applies the adult cutoff on a leap day in UTC', () => {
    expect(parseLocalDate('2025-02-29')).toBeUndefined();
    expect(localDateKey(parseLocalDate('2008-02-29')!)).toBe('2008-02-29');
    expect(localDateKey(latestVolunteerBirthday(new Date('2024-02-29T23:59:00Z')))).toBe('2006-02-28');
    expect(localDateKey(latestVolunteerBirthday(new Date('2024-03-01T00:01:00Z')))).toBe('2006-03-01');
  });
  it('rejects rolled dates and invalid times', () => {
    expect(() => eventStart('2025-02-29', '08:00')).toThrow();
    expect(() => eventStart('2028-02-29', '24:00')).toThrow();
    expect(eventStart('2028-02-29', '08:00').getDate()).toBe(29);
  });
  it('uses the chosen map pin for distance while preserving a named venue and dates', () => {
    const now = new Date(2028, 2, 3, 10);
    const event: OceanEvent = {
      id: 'coast', title: 'Coast cleanup', category: 'Cleanup', difficulty: 'Moderate', description: '',
      location: 'Harbor entrance', latitude: 16, longitude: 108, capacity: 0, event_date: new Date(2028,2,4,9).toISOString(),
    };
    const later = { ...event, id: 'later', event_date: new Date(2028,2,11,9).toISOString() };
    const unknown = { ...event, id:'unknown', latitude:null, longitude:null };
    const filters = {eventCategory:'Cleanup', eventDifficulty:'Moderate', eventRadius:'2', mapOrigin:'16, 108', eventPeriod:'Weekend'};
    expect(upcomingEvents([unknown,later,event],filters,now).map(e=>e.id)).toEqual(['coast']);
    expect(upcomingEvents([event],{...filters,eventDifficulty:'Advanced'},now)).toEqual([]);
    expect(mapItems([], [unknown,event], {mapOrigin:'16, 108', mapRadius:'2'},+now)).toMatchObject([
      {id:'coast',location:'Harbor entrance',coordinate:{latitude:16,longitude:108},distance:0},
    ]);
  });
  it('deduplicates shared pins and groups nearby coordinates when zoomed out', () => {
    const shared = {id:'one',category:'animal' as const,status:'reviewing' as const,latitude:16.1,longitude:108.2,observed_on:'2026-11-29',severity:null,waste:[]};
    const privateRow:OceanReport = {id:'one',category:'animal',status:'reviewing',owner_id:'owner',title:'My observation',location:'16.109, 108.209',created_at:'2026-11-29'};
    expect(mapItems([privateRow],[],{},Date.now(),[shared])).toMatchObject([{title:'My observation'}]);
    expect(mapItems([],[],{},Date.now(),[shared])).toMatchObject([{title:'Marine wildlife observation',approximate:true}]);
    const places=[0,0.001,2].map((delta,i)=>({id:String(i),title:String(i),coordinate:{latitude:0,longitude:delta}}));
    expect(clusterPlaces(places,0.16).map(c=>c.members.length)).toEqual([2,1]);
    expect(clusterPlaces(places,0.001).length).toBe(3);
  });
  it('keeps the surrounding map visible for overlapping reports, including at the date line', () => {
    const first = { latitude: 16.06, longitude: 179.999 };
    expect(neighborhoodRegion([first, first])?.longitudeDelta).toBe(0.025);
    expect(neighborhoodRegion([first, { latitude: 16.061, longitude: -179.999 }])).toBeDefined();
    expect(neighborhoodRegion([first, { latitude: 17, longitude: 179.99 }])).toBeUndefined();
    expect(neighborhoodRegion([])).toBeUndefined();
  });
  it('groups calendar events by the selected local day and month', () => {
    const event = (id: string, date: string): OceanEvent => ({
      id,
      title: id,
      description: '',
      location: 'Harbor',
      event_date: date,
      capacity: 0,
    });
    const day = new Date(2028, 1, 29);
    const groups = calendarMonth(day, [
      event('next', '2028-03-01T01:00'),
      event('earlier', '2028-02-01T08:00'),
      event('selected', '2028-02-29T22:00'),
    ]);
    expect(groups.days).toBe(29);
    expect(groups.selectedEvents.map((e) => e.id)).toEqual(['selected']);
    expect(groups.otherEvents.map((e) => e.id)).toEqual(['earlier']);
  });
  it('shows resolved reports in the list without putting closed reports back on the active map', () => {
    const closed: OceanReport = {
      id: 'closed', status: 'resolved', category: 'pollution', location: '16.055, 108.245',
      title: 'Recovered waste', owner_id: 'u', created_at: '2026-10-01',
    };
    const data = { reports: [closed], events: [], sharedPins: [], observations: [] };
    expect(visibleMapItems(data, {})).toHaveLength(0);
    expect(visibleMapItems(data, {}, 'list')).toMatchObject([{ id: 'closed', status: 'resolved' }]);
    expect(visibleMapItems(data, { mapStatus: 'submitted' }, 'list')).toHaveLength(0);
  });
  it('filters mapped reports by distance, severity and text without guessing named coordinates', () => {
    const report: OceanReport = {
      id: 'near',
      owner_id: 'u',
      category: 'pollution',
      title: 'Harbor plastic',
      location: '16.055, 108.245',
      created_at: '2026-10-01',
      status: 'submitted',
      details: { severity: 'High', waste: 'Plastic' },
    };
    const results = mapItems(
      [
        report,
        { ...report, id: 'far', location: '18, 108' },
        { ...report, id: 'place', location: 'Harbor' },
      ],
      [],
      {
        mapOrigin: report.location,
        mapSearch: 'plastic',
        mapRadius: '1',
        mapSeverity: 'Urgent',
      },
    );
    expect(results.map((r) => r.id)).toEqual(['near']);
    expect(results[0].distance).toBe(0);
  });
  it('counts consecutive active days across months and ignores reward redemption', () => {
    const act = (date: string, points: number) => ({
      title: 'Activity',
      date,
      points,
    });
    expect(
      dayStreak(
        [act('2026-10-31T12:00', 10), act('2026-11-01T15:00', 10), act('2026-11-02T08:00', -300)],
        new Date('2026-11-02T12:00'),
      ),
    ).toBe(2);
    expect(levelFor(3000).name).toBe('Planet Protector');
    expect(levelFor(2999).remaining).toBe(1);
  });
  it('starts each XP interval at zero and bases badges on recorded activity', () => {
    expect(levelFor(0).fraction).toBe(0);
    expect(levelFor(50).fraction).toBe(0.5);
    expect(levelFor(100).fraction).toBe(0);
    expect(levelFor(110)).toMatchObject({ start: 100, target: 500, fraction: 0.025, remaining: 390 });
    expect(levelFor(7000).fraction).toBe(1);
    expect(new Set(badges.map(b => b.title)).size).toBe(24);
    expect(new Set(badges.map(b => b.art)).size).toBe(badges.length);
    expect(badges.every(b => badgeProgress(b, {}) === 0)).toBe(true);
    const team = badges.find(b => b.title === 'Team Player')!;
    expect(badgeProgress(team, { events: 2 })).toBe(2);
    expect(badgeProgress(team, { events: 9 })).toBe(team.target);
  });
  it('accepts recovery codes and the exact project recovery link', () => {
    const host = 'https://ocean.example';
    expect(recoveryProof('123456', 'student@example.invalid', host)).toMatchObject({ token: '123456' });
    expect(recoveryProof(host + '/auth/v1/verify?type=recovery&token=fixture_7', '', host)).toEqual({
      type: 'recovery',
      token_hash: 'fixture_7',
    });
    expect(() =>
      recoveryProof('https://other.example/auth/v1/verify?type=recovery&token=fixture_7', '', host),
    ).toThrow();
  });
  it('rejects unrelated email links during password recovery', () => {
    const host = 'https://ocean.example';
    for (const type of ['signup', 'magiclink', 'email']) {
      expect(() => recoveryProof(host + '/auth/v1/verify?type=' + type + '&token=abc', '', host)).toThrow();
    }
  });
  it('escapes markup, spreadsheet formulas and CSV quotes in exported report text', () => {
    expect(reportHtml('Ocean <class>', [['', '<text>&', '']])).toContain('&lt;text&gt;&amp;');
    expect(reportCsv([['2026-11-26', '=SUM(1,2)', 'said "hi"']])).toContain(
      '"\'=SUM(1,2)","said ""hi"""',
    );
  });
});
