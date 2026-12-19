import { Router } from 'express';
import { forRequest, one, rpc } from '../../db/request.js';
import { requireAdmin, requireUser } from '../../middleware/auth.js';
import { HttpError } from '../../middleware/errors.js';
import {
  adminUserId,
  adminUserList,
  adminUserLock,
  listArgs,
  toPage,
  type AdminUserDetail,
  type AdminUserRow,
} from './adminUserInput.js';

// Admin user management. The SQL functions check the admin role again, refuse locking the
// caller or another admin, and read auth.users, which members' own queries never can.
export const adminUserRoutes = Router();

adminUserRoutes.get('/', requireUser, requireAdmin, async (req, res) => {
  const input = adminUserList.parse(req.query);
  const rows = await forRequest(req, db => rpc<AdminUserRow>(db, 'admin_list_users', listArgs(input)));
  res.json(toPage(rows, input.offset));
});

adminUserRoutes.get('/:id', requireUser, requireAdmin, async (req, res) => {
  const target = adminUserId.parse(req.params.id);
  const rows = await forRequest(req, db => rpc<AdminUserDetail>(db, 'admin_user_detail', { target }));
  res.json(one(rows, 'User not found.'));
});

adminUserRoutes.post('/:id/lock', requireUser, requireAdmin, async (req, res) => {
  const target = adminUserId.parse(req.params.id);
  const { locked } = adminUserLock.parse(req.body ?? {});
  const [row] = await forRequest(req, db =>
    rpc<{ admin_set_user_lock: boolean }>(db, 'admin_set_user_lock', { target, locked }),
  );
  const result = row?.admin_set_user_lock;
  if (result === null || result === undefined) throw new HttpError(404, 'User not found.', 'PGRST116');
  res.json({ id: target, locked: result });
});
