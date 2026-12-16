// Admin dashboard (Q-36) for the hosted API. Data is read under the caller's own token,
// so the project's row level security still applies; the role check gives non-admins a clear 403.
import { Router } from 'express';
import { HttpError } from '../middleware/errors.js';
import {
  buildAdminOverview,
  dayKey,
  shiftDay,
  type EventPlace,
  type RecapRow,
  type SignupRow,
  type WasteRecapRow,
} from '../modules/impact/adminOverview.js';
import { cityParam, type Region } from '../modules/impact/regions.js';
import { allPages, route, tokenOf, value } from './client.js';

export const admin = Router();

/**
 * PostgREST filter for events of one place: a map point inside the unit's box, or no map
 * point at all (those are then matched by their typed location in buildAdminOverview).
 */
function eventsIn(region: Region) {
  const [[s, w], [n, e]] = region.bounds;
  return `and(latitude.gte.${s},latitude.lte.${n},longitude.gte.${w},longitude.lte.${e}),latitude.is.null`;
}

admin.get(
  '/impact/admin-overview',
  route(async (db, req) => {
    const { data } = await db.auth.getClaims(tokenOf(req)!);
    const role = (data?.claims.app_metadata as { role?: string } | undefined)?.role;
    if (role !== 'admin') throw new HttpError(403, 'Administrator role required.', 'forbidden');
    const region = cityParam(req.query.city);
    const since = shiftDay(dayKey(new Date()), 70);
    const yesterday = new Date(Date.now() - 86_400_000).toISOString();
    const [reports, events, counts, waste, recaps, signups, wasteRecaps] = await Promise.all([
      // Report locations are text ("lat, lon" or a typed place), so they are filtered after reading.
      allPages((a, b) =>
        db.from('reports').select('id,title,category,location,status,details,created_at')
          .order('created_at', { ascending: false }).order('id').range(a, b),
      ),
      allPages((a, b) => {
        const query = db.from('events').select('id,title,location,latitude,longitude,event_date,ended_at')
          .is('ended_at', null).gte('event_date', yesterday);
        return (region ? query.or(eventsIn(region)) : query).order('id').range(a, b);
      }),
      db.rpc('event_participant_counts').then(value),
      region
        ? []
        : allPages((a, b) =>
            db.from('measured_waste_by_day').select('metric_date,total_kg').gte('metric_date', since)
              .order('metric_date').range(a, b),
          ),
      region
        ? db.from('event_recaps').select('created_at,total_kg,event:events!inner(title,location,latitude,longitude)')
            .or(eventsIn(region), { referencedTable: 'event' })
            .order('created_at', { ascending: false }).limit(50).then(value)
        : db.from('event_recaps').select('created_at,total_kg,event:events(title,location)')
            .order('created_at', { ascending: false }).limit(5).then(value),
      // Quiet if the function has not been deployed: the dashboard loads without sign-ups.
      db.rpc('admin_registration_activity').then((r) => (r.error ? [] : (r.data as SignupRow[]))),
      // With a place, waste comes from the recaps of that place's events.
      region
        ? allPages((a, b) =>
            db.from('event_recaps')
              .select('event_id,total_kg,created_at,event:events!inner(event_date,is_example,location,latitude,longitude)')
              .not('total_kg', 'is', null).gte('event.event_date', since + 'T00:00:00Z')
              .or(eventsIn(region), { referencedTable: 'event' })
              .order('id').range(a, b),
          )
        : [],
    ]);
    // Sign-ups name their event; its place decides whether they count for the chosen unit.
    const ids = region ? [...new Set(signups.map((s) => s.event_id))] : [];
    const places = ids.length
      ? ((await db.from('events').select('id,location,latitude,longitude').in('id', ids).then(value)) ?? []) as (EventPlace & { id: string })[]
      : [];
    const placeOf = new Map(places.map((p) => [p.id, p]));
    return buildAdminOverview({
      reports,
      events,
      counts: counts ?? [],
      waste,
      recaps: (recaps ?? []) as unknown as RecapRow[],
      signups: signups.map((s) => ({ ...s, place: placeOf.get(s.event_id) ?? null })),
      region,
      wasteRecaps: wasteRecaps as unknown as WasteRecapRow[],
    });
  }),
);
