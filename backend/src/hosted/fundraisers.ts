import { Router } from 'express';
import { route, value } from './client.js';
import {
  donationBody,
  donationColumns,
  fundraiserBody,
  fundraiserColumns,
  manualDonationBody,
  noProgress,
  reviewBody,
  type Progress,
} from '../modules/events/fundraiserFields.js';

// Event donations by VietQR transfer. Row level security in the hosted project decides
// who may change a fundraiser or review a donation; see the event_fundraisers migration.
export const fundraisers = Router();
const fundraiserFields = fundraiserColumns.replaceAll(' ', '');
const donationFields = donationColumns.replaceAll(' ', '');

fundraisers.get(
  '/events/:id/fundraiser',
  route(async (db, req) => {
    const fundraiser = value(
      await db.from('event_fundraisers').select(fundraiserFields).eq('event_id', req.params.id).maybeSingle(),
    );
    if (!fundraiser) return { fundraiser: null, progress: noProgress };
    const totals = value(await db.rpc('event_fundraiser_progress', { target: req.params.id })) as Progress[] | null;
    return { fundraiser, progress: totals?.[0] ?? noProgress };
  }, 'public'),
);
fundraisers.put(
  '/events/:id/fundraiser',
  // Not .upsert(): PostgREST would insert updated_at and set event_id on conflict, and members
  // may do neither (column grants in the migration). Update the saved account, else add one.
  route(async (db, req) => {
    const body = fundraiserBody.parse(req.body);
    const updated = value(
      await db
        .from('event_fundraisers')
        .update({ ...body, updated_at: new Date().toISOString() })
        .eq('event_id', req.params.id)
        .select(fundraiserFields)
        .maybeSingle(),
    );
    if (updated) return updated;
    return value(
      await db
        .from('event_fundraisers')
        .insert({ event_id: req.params.id, ...body })
        .select(fundraiserFields)
        .single(),
    );
  }),
);
fundraisers.delete(
  '/events/:id/fundraiser',
  route(async (db, req) => {
    value(await db.from('event_fundraisers').delete().eq('event_id', req.params.id));
    return { ok: true };
  }),
);
fundraisers.get(
  '/events/:id/donations',
  route(async (db, req) =>
    value(
      await db
        .from('event_donations')
        .select(donationFields)
        .eq('event_id', req.params.id)
        .order('created_at', { ascending: false })
        .order('id'),
    ),
  ),
);
fundraisers.post(
  '/events/:id/donations',
  route(
    async (db, req, uid) => {
      const body = donationBody.parse(req.body);
      const saved = await db
        .from('event_donations')
        .insert({ ...body, event_id: req.params.id })
        .select(donationFields)
        .single();
      // A retried request returns the donation saved the first time.
      if (saved.error?.code === '23505' && body.id)
        return value(
          await db.from('event_donations').select(donationFields).eq('id', body.id).eq('donor_id', uid).single(),
        );
      return value(saved);
    },
    'member',
    201,
  ),
);
fundraisers.post(
  '/events/:id/donations/manual',
  route(
    async (db, req) =>
      value(
        await db
          .from('event_donations')
          .insert({
            ...manualDonationBody.parse(req.body),
            event_id: req.params.id,
            status: 'confirmed',
            manual: true,
          })
          .select(donationFields)
          .single(),
      ),
    'member',
    201,
  ),
);
fundraisers.patch(
  '/events/donations/:donationId',
  route(async (db, req) =>
    value(
      await db
        .from('event_donations')
        .update(reviewBody.parse(req.body))
        .eq('id', req.params.donationId)
        .select(donationFields)
        .single(),
    ),
  ),
);
