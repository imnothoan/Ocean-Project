import { Router } from 'express';
import { z } from 'zod';
import { allPages, client, fields, route, value } from './client.js';

export const catalog = Router();

// Only the published research catalogue is common to all phones. Fetch
// with the public key alone, never a member's session or live report pins.
function research() {
  const db = client();
  return allPages((a, b) => db.from('coastal_observations')
    .select('id,kind,title,subtitle,observed_period,latitude,longitude,citation,source_url')
    .order('id').range(a, b));
}
let catalogue: { read: ReturnType<typeof research>; until: number } | undefined;
export function publicObservations() {
  if (catalogue && catalogue.until > Date.now()) return catalogue.read;
  const read = research();
  catalogue = { read, until: Date.now() + 180_000 };
  void read.catch(() => { if (catalogue?.read === read) catalogue = undefined; });
  return read;
}
catalog.get('/map/observations', route(publicObservations, 'public'));
catalog.get(
  '/map/pins',
  route(
    async (db) =>
      allPages((a, b) =>
        db
          .from('published_map_reports')
          .select('id,category,status,latitude,longitude,observed_on,severity,waste')
          .order('id')
          .range(a, b),
      ),
    'public',
  ),
);
catalog.get(
  '/impact/waste-by-day',
  route(
    async (db) =>
      allPages((a, b) =>
        db
          .from('measured_waste_by_day')
          .select('metric_date,total_kg,plastic_kg,organic_kg,other_kg')
          .order('metric_date')
          .range(a, b),
      ),
    'public',
  ),
);
catalog.get(
  '/learning/guides',
  route(async (db, req) => {
    let q = db
      .from('field_guides')
      .select(
        'kind,slug,title,categories,summary,detail,frame_id,source_name,source_url,title_vi,summary_vi,detail_vi',
      );
    if (req.query.kind) q = q.eq('kind', String(req.query.kind));
    return value(await q.order('sort_order').order('slug'));
  }, 'public'),
);
catalog.get(
  '/learning/saved',
  route(async (db, _, uid) =>
    (value(await db.from('saved_guides').select('frame_id').eq('user_id', uid)) || []).map((r) => r.frame_id),
  ),
);
catalog.put(
  '/learning/saved/:id',
  route(
    async (db, req, uid) =>
      value(
        await db
          .from('saved_guides')
          .upsert(
            { user_id: uid, frame_id: req.params.id },
            { onConflict: 'user_id,frame_id', ignoreDuplicates: true },
          ),
      ),
    'member',
    204,
  ),
);
catalog.delete(
  '/learning/saved/:id',
  route(
    async (db, req, uid) =>
      value(await db.from('saved_guides').delete().eq('user_id', uid).eq('frame_id', req.params.id)),
    'member',
    204,
  ),
);
catalog.get(
  '/learning/progress',
  route(async (db, _, uid) =>
    value(await db.from('learning_progress').select('activity,completed_at').eq('user_id', uid)),
  ),
);
catalog.post(
  '/learning/green-guide/complete',
  route(async (db) => {
    value(await db.rpc('complete_green_guide'));
    return { ok: true };
  }),
);
catalog.post(
  '/learning/sorting-quiz',
  route(async (db, req) => {
    value(await db.rpc('complete_sorting_quiz', { answer: req.body.answer }));
    return { ok: true };
  }),
);
catalog.get(
  '/gamification/points',
  route(async (db) => ({ points: value(await db.rpc('ocean_points')) })),
);
catalog.get(
  '/gamification/xp',
  route(async (db) => allPages((a, b) => db.rpc('my_xp_activity').order('id').range(a, b))),
);
catalog.get(
  '/gamification/badges',
  route(async (db, req) =>
    value(await db.rpc('ocean_badge_metrics', { zone_name: req.query.zone || 'UTC' })),
  ),
);
catalog.get(
  '/gamification/leaderboard',
  route(async (db, req) =>
    value(
      await db.rpc('community_standings', {
        period: z.enum(['week', 'month', 'all']).default('week').parse(req.query.period),
      }),
    ),
  ),
);
catalog.get(
  '/gamification/claims',
  route(async (db, _, uid) =>
    value(await db.from('reward_claims').select('id,cost,claimed_at').eq('user_id', uid)),
  ),
);
catalog.post(
  '/gamification/rewards/redeem',
  route(async (db) => ({ code: value(await db.rpc('redeem_class_reward')) })),
);
catalog.get(
  '/donations/campaigns',
  route(
    async (db) =>
      value(
        await db
          .from('fundraising_campaigns')
          .select(
            'id,name,name_vi,category,goal_usd,description,description_vi,organizer,cover_url,image_key',
          )
          .order('published_at', { ascending: false }),
      ),
    'public',
  ),
);
catalog.get(
  '/donations/campaigns/:id/updates',
  route(
    async (db, req) =>
      value(
        await db
          .from('campaign_updates')
          .select('id,title,body,title_vi,body_vi')
          .eq('campaign_id', req.params.id)
          .eq('kind', req.query.kind || 'update')
          .order('published_at', { ascending: false }),
      ),
    'public',
  ),
);
const pledges = 'id,amount,campaign,campaign_id,donor_name,note,status,created_at';
catalog.get(
  '/donations/pledges',
  route(async (db, _, uid) =>
    allPages((a, b) =>
      db
        .from('donations')
        .select(pledges)
        .eq('donor_id', uid)
        .order('created_at', { ascending: false })
        .order('id')
        .range(a, b),
    ),
  ),
);
catalog.post(
  '/donations/pledges',
  route(
    async (db, req, uid) => {
      const data = {
        ...fields(req.body, 'id donor_name amount campaign campaign_id note'),
        donor_id: uid,
        status: 'pledged',
      };
      const saved = await db.from('donations').insert(data).select(pledges).single();
      if (saved.error?.code === '23505' && req.body.id)
        return value(
          await db.from('donations').select(pledges).eq('id', req.body.id).eq('donor_id', uid).single(),
        );
      return value(saved);
    },
    'member',
    201,
  ),
);
catalog.get(
  '/volunteers/applications',
  route(async (db) =>
    value(await db.from('volunteer_applications').select('*').order('submitted_at', { ascending: false })),
  ),
);
catalog.post(
  '/volunteers/applications',
  route(
    async (db, req) =>
      value(
        await db
          .from('volunteer_applications')
          .insert(
            fields(req.body, 'full_name birth_date email phone location motivation hours terms_accepted'),
          )
          .select()
          .single(),
      ),
    'member',
    201,
  ),
);
catalog.patch(
  '/volunteers/applications/:id',
  route(async (db, req) =>
    value(
      await db
        .from('volunteer_applications')
        .update({ status: z.enum(['approved', 'rejected']).parse(req.body.status) })
        .eq('user_id', req.params.id)
        .eq('status', 'pending')
        .select('user_id,status')
        .single(),
    ),
  ),
);
catalog.post(
  '/volunteers/training',
  route(async (db, req) => ({
    result: value(await db.rpc('advance_volunteer_training', fields(req.body, 'lesson answers'))),
  })),
);
