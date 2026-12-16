import { Router } from 'express';
import { fields, allPages, route, value } from './client.js';

export const reports = Router();
const columns = 'id,owner_id,category,title,location,status,details,share_map_pin,created_at';
reports.get(
  '/reports',
  route(async (db) =>
    allPages((a, b) =>
      db
        .from('reports')
        .select(
          columns +
            ',report_evidence(storage_path,created_at),report_status_history(status,created_at,note),report_followups(note,evidence_path,created_at)',
        )
        .order('created_at', { ascending: false })
        .order('id')
        .order('created_at', { referencedTable: 'report_status_history' })
        .order('created_at', { referencedTable: 'report_evidence' })
        .order('created_at', { referencedTable: 'report_followups', ascending: false })
        .range(a, b),
    ),
  ),
);
reports.post(
  '/reports',
  route(
    async (db, req, uid) =>
      value(
        await db
          .from('reports')
          .insert({
            ...fields(req.body, 'id category title location details share_map_pin'),
            owner_id: uid,
          })
          .select(columns)
          .single(),
      ),
    'member',
    201,
  ),
);
reports.patch(
  '/reports/:id',
  route(async (db, req, uid) =>
    value(
      await db
        .from('reports')
        .update(fields(req.body, 'title location details'))
        .eq('id', req.params.id)
        .eq('owner_id', uid)
        .eq('status', 'submitted')
        .select(columns)
        .single(),
    ),
  ),
);
reports.delete(
  '/reports/:id',
  route(
    async (db, req, uid) =>
      value(
        await db.from('reports').delete().eq('id', req.params.id).eq('owner_id', uid).select('id').single(),
      ),
    'member',
    204,
  ),
);
reports.get(
  '/reports/:id/history',
  route(async (db, req) =>
    value(
      await db
        .from('report_status_history')
        .select('id,report_id,status,note,created_at,actor_id')
        .eq('report_id', req.params.id)
        .order('created_at'),
    ),
  ),
);
reports.post(
  '/reports/:id/evidence',
  route(
    async (db, req, uid) =>
      value(
        await db
          .from('report_evidence')
          .insert({
            ...fields(req.body, 'storage_path content_type byte_size'),
            report_id: req.params.id,
            owner_id: uid,
          })
          .select('id,storage_path,created_at')
          .single(),
      ),
    'member',
    201,
  ),
);
reports.post(
  '/reports/:id/followups',
  route(
    async (db, req) =>
      value(
        await db
          .from('report_followups')
          .insert({ ...fields(req.body, 'note evidence_path'), report_id: req.params.id })
          .select('note,evidence_path,created_at')
          .single(),
      ),
    'member',
    201,
  ),
);
reports.post(
  '/reports/:id/review',
  route(async (db, req) => {
    value(
      await db.rpc('review_report', {
        target: req.params.id,
        reason: '',
        ...fields(req.body, 'expected_status next_status reason'),
      }),
    );
    return { ok: true };
  }),
);
reports.post(
  '/reports/:id/map-pin',
  route(async (db, req) => {
    value(await db.rpc('set_my_map_pin', { target: req.params.id, visible: req.body.visible }));
    return { ok: true };
  }),
);
const notice = 'id,user_id,title,body,report_id,read_at,created_at,kind,priority,pinned';
reports.get(
  '/notifications',
  route(async (db, _req, uid) =>
    value(await db.from('notifications').select(notice).eq('user_id', uid)
      .order('pinned', { ascending: false }).order('created_at', { ascending: false }).order('id').limit(50)),
  ),
);
reports.post(
  '/notifications/read-all',
  route(async (db, _req, uid) => {
    value(await db.from('notifications').update({ read_at: new Date().toISOString() })
      .eq('user_id', uid).is('read_at', null));
  }, 'member', 204),
);
reports.post(
  '/notifications/:id/read',
  route(async (db, req) =>
    value(
      await db
        .from('notifications')
        .update({ read_at: new Date().toISOString() })
        .eq('id', req.params.id)
        .select(notice)
        .single(),
    ),
  ),
);
