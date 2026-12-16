import { Router } from 'express';
import { z } from 'zod';
import { allPages, fields, route, value } from './client.js';

export const events = Router();
const eventFields =
  'title description event_date location capacity latitude longitude difficulty category duration_minutes preparation safety cover_path pledge_campaign_id';
const columns = 'id,owner_id,ended_at,' + eventFields.replaceAll(' ', ',');
const registration = 'id,event_id,owner_id,status,participant_name,volunteer_role,created_at';
const recap =
  'id,event_id,author_id,body,created_at,total_kg,recyclable_kg,participant_count,restored_area_m2,photo_path,photo_paths';
const message = 'id,event_id,user_id,body,created_at,edited_at,deleted_at';
events.get(
  '/events',
  route(async (db, req) => {
    const now = new Date().toISOString();
    return allPages((a, b) => {
      let q = db.from('events').select(columns);
      if (req.query.scope !== 'all') q = q.is('ended_at', null).gte('event_date', now);
      return q.order('event_date').order('id').range(a, b);
    });
  }, 'public'),
);
events.post(
  '/events',
  route(
    async (db, req, uid) =>
      value(
        await db
          .from('events')
          .insert({
            ...fields(req.body, eventFields),
            owner_id: uid,
          })
          .select(columns)
          .single(),
      ),
    'member',
    201,
  ),
);
events.patch(
  '/events/:id',
  route(async (db, req, uid) =>
    value(
      await db
        .from('events')
        .update(fields(req.body, eventFields + ' ended_at'))
        .eq('id', req.params.id)
        .eq('owner_id', uid)
        .select(columns)
        .single(),
    ),
  ),
);
events.delete(
  '/events/:id',
  route(async (db, req, uid) =>
    value(await db.from('events').delete().eq('id', req.params.id).eq('owner_id', uid).select('id').single()),
  ),
);
events.get(
  '/events/participant-counts',
  route(async (db) => value(await db.rpc('event_participant_counts')), 'public'),
);
events.get(
  '/events/checkin-counts',
  route(async (db) => value(await db.rpc('event_checkin_counts')), 'member'),
);
events.get(
  '/events/registrations',
  route(async (db) =>
    allPages((a, b) =>
      db
        .from('event_registrations')
        .select(registration)
        .order('created_at', { ascending: false })
        .order('id')
        .range(a, b),
    ),
  ),
);
events.post(
  '/events/:id/registrations',
  route(
    async (db, req, uid) => {
      const saved = await db
        .from('event_registrations')
        .insert({
          ...fields(req.body, 'participant_name participant_email phone volunteer_role'),
          owner_id: uid,
          event_id: req.params.id,
        })
        .select(registration)
        .single();
      if (saved.error?.code === '23505')
        return value(
          await db
            .from('event_registrations')
            .select(registration)
            .eq('owner_id', uid)
            .eq('event_id', req.params.id)
            .single(),
        );
      return value(saved);
    },
    'member',
    201,
  ),
);
events.get(
  '/events/:id/participants',
  route(async (db, req) =>
    value(
      await db
        .from('event_registrations')
        .select('id,participant_name,participant_email,status')
        .eq('event_id', req.params.id)
        .order('created_at'),
    ),
  ),
);
events.patch(
  '/events/registrations/:id',
  route(async (db, req) =>
    value(
      await db
        .from('event_registrations')
        .update({ status: z.enum(['approved', 'rejected']).parse(req.body.status) })
        .eq('id', req.params.id)
        .select(registration)
        .single(),
    ),
  ),
);
events.get(
  '/events/checkins',
  route(async (db, _, uid) =>
    allPages((a, b) =>
      db.from('event_checkins').select('id,event_id,created_at').eq('user_id', uid).order('id').range(a, b),
    ),
  ),
);
// The profile needs attendance and weigh-ins, not bodies, photos or every
// other event. Use the viewer's check-ins as the root so RLS still applies.
events.get(
  '/events/my-impact',
  route(async (db, _, uid) => {
    type Visit = {
      events: {
        owner_id: string;
        event_date: string;
        event_recaps: { author_id: string; total_kg: number | null }[];
      } | null;
    };
    const visits = await allPages<Visit>((a, b) =>
      db.from('event_checkins')
        .select('events(owner_id,event_date,event_recaps(author_id,total_kg))')
        .eq('user_id', uid)
        .order('id')
        .order('created_at', { referencedTable: 'events.event_recaps', ascending: false })
        .order('id', { referencedTable: 'events.event_recaps', ascending: false })
        .range(a, b)
        .overrideTypes<Visit[], { merge: false }>(),
    );
    const now = Date.now();
    const readings = visits.flatMap(({ events: event }) => {
      if (!event || Date.parse(event.event_date) > now) return [];
      const latest = event.event_recaps.find(row => row.author_id === event.owner_id && row.total_kg != null);
      return latest ? [{ metric_date: event.event_date.slice(0, 10), total_kg: Number(latest.total_kg) }] : [];
    });
    return { count: visits.length, readings };
  }),
);
events.post(
  '/events/:id/checkin',
  route(async (db, req) =>
    value(await db.rpc('check_in_to_event', { target: req.params.id, supplied_code: req.body.code })),
  ),
);
events.get(
  '/events/:id/checkin-code',
  route(async (db, req) => ({
    code: value(await db.rpc('get_event_checkin_code', { target: req.params.id })),
  })),
);
events.get(
  '/events/:id/feedback',
  route(async (db, req) => value(await db.rpc('event_feedback_list', { target: req.params.id })), 'member'),
);
events.put(
  '/events/:id/feedback',
  route(async (db, req, uid) =>
    value(
      await db
        .from('event_feedback')
        .upsert(
          {
            ...fields(req.body, 'rating thoughts enjoyed join_again'),
            user_id: uid,
            event_id: req.params.id,
          },
          { onConflict: 'event_id,user_id' },
        )
        .select()
        .single(),
    ),
  ),
);
events.get(
  '/events/:id/messages',
  route(async (db, req) => {
    const q = z
      .object({
        direction: z.enum(['newest', 'earlier', 'later']).default('later'),
        cursor_id: z.string().uuid().optional(),
        cursor_created_at: z.string().datetime({ offset: true }).optional(),
        limit: z.coerce.number().int().min(1).max(200).default(200),
      })
      .parse(req.query);
    const ascending = q.direction === 'later';
    let query = db.from('event_messages').select(message).eq('event_id', req.params.id);
    if (q.cursor_id && q.cursor_created_at) {
      const op = ascending ? 'gt' : 'lt';
      query = query.or(
        `created_at.${op}.${q.cursor_created_at},and(created_at.eq.${q.cursor_created_at},id.${op}.${q.cursor_id})`,
      );
    }
    return value(await query.order('created_at', { ascending }).order('id', { ascending }).limit(q.limit));
  }),
);
events.post(
  '/events/:id/messages',
  route(
    async (db, req, uid) =>
      value(
        await db
          .from('event_messages')
          .insert({ event_id: req.params.id, user_id: uid, body: req.body.body })
          .select(message)
          .single(),
      ),
    'member',
    201,
  ),
);
events.patch(
  '/events/:id/messages/:messageId',
  route(async (db, req, uid) =>
    value(
      await db
        .from('event_messages')
        .update({ body: z.string().trim().min(1).max(2000).parse(req.body?.body), edited_at: new Date().toISOString() })
        .eq('id', req.params.messageId)
        .eq('event_id', req.params.id)
        .eq('user_id', uid)
        .is('deleted_at', null)
        .select(message)
        .single(),
    ),
  ),
);
events.delete(
  '/events/:id/messages/:messageId',
  route(async (db, req, uid) =>
    value(
      await db
        .from('event_messages')
        .update({ body: '-', deleted_at: new Date().toISOString() })
        .eq('id', req.params.messageId)
        .eq('event_id', req.params.id)
        .eq('user_id', uid)
        .is('deleted_at', null)
        .select(message)
        .single(),
    ),
  ),
);
events.get(
  '/events/recaps',
  route(
    async (db) =>
      allPages((a, b) =>
        db
          .from('event_recaps')
          .select(recap)
          .order('created_at', { ascending: false })
          .order('id')
          .range(a, b),
      ),
    'public',
  ),
);
events.get(
  '/events/:id/recaps',
  route(
    async (db, req) =>
      value(
        await db
          .from('event_recaps')
          .select(recap)
          .eq('event_id', req.params.id)
          .order('created_at', { ascending: false }),
      ),
    'public',
  ),
);
events.post(
  '/events/:id/recaps',
  route(
    async (db, req, uid) =>
      value(
        await db
          .from('event_recaps')
          .insert({
            ...fields(req.body, 'body total_kg recyclable_kg participant_count restored_area_m2 photo_path photo_paths'),
            event_id: req.params.id,
            author_id: uid,
          })
          .select(recap)
          .single(),
      ),
    'member',
    201,
  ),
);
events.get(
  '/events/:id/team',
  route(async (db, req) =>
    value(
      await db
        .rpc('event_team_directory', { target: req.params.id })
        .order('is_organizer', { ascending: false })
        .order('display_name')
        .order('member_id'),
    ),
  ),
);
// My Events only needs progress, not the names of every packed item.
events.get(
  '/events/packing-counts',
  route(async (db, _req, uid) => {
    const rows = await allPages<{ event_id: string }>((from, to) =>
      db.from('event_packing_items').select('event_id').eq('owner_id', uid)
        .order('event_id').order('item_name').range(from, to),
    );
    const counts: Record<string, number> = {};
    for (const { event_id } of rows) counts[event_id] = (counts[event_id] ?? 0) + 1;
    return counts;
  }),
);
events.get(
  '/events/:id/packing',
  route(async (db, req, uid) =>
    (
      value(
        await db
          .from('event_packing_items')
          .select('item_name')
          .eq('owner_id', uid)
          .eq('event_id', req.params.id),
      ) || []
    ).map((r) => r.item_name),
  ),
);
events.put(
  '/events/:id/packing/:item',
  route(
    async (db, req) => {
      const saved = await db
        .from('event_packing_items')
        .insert({ event_id: req.params.id, item_name: req.params.item });
      if (saved.error?.code !== '23505') value(saved);
    },
    'member',
    204,
  ),
);
events.delete(
  '/events/:id/packing/:item',
  route(
    async (db, req, uid) =>
      value(
        await db
          .from('event_packing_items')
          .delete()
          .eq('event_id', req.params.id)
          .eq('owner_id', uid)
          .eq('item_name', req.params.item),
      ),
    'member',
    204,
  ),
);
