import { Router } from 'express';
import { allPages, route, value } from './client.js';
import {
  donationBody,
  donationColumns,
  fundraiserBody,
  fundraiserColumns,
  manualDonationBody,
  noProgress,
  orderFundraisers,
  type OpenFundraiser,
  reviewBody,
  type Progress,
} from '../modules/events/fundraiserFields.js';

// Event donations by VietQR transfer. Row level security in the hosted project decides
// who may change a fundraiser or review a donation; see the event_fundraisers migration.
export const fundraisers = Router();
const fundraiserFields = fundraiserColumns.replaceAll(' ', '');
const donationFields = donationColumns.replaceAll(' ', '');

type ListedFundraiser = {
  event_id: string;
  goal_vnd: number | null;
  events: Pick<OpenFundraiser, 'title' | 'category' | 'cover_path' | 'location' | 'event_date' | 'ended_at'> & {
    owner_id: string | null;
  };
};
fundraisers.get(
  '/events/fundraisers',
  route(async (db) => {
    const listed = (await allPages((a, b) =>
      db
        .from('event_fundraisers')
        .select('event_id,goal_vnd,events!inner(title,category,cover_path,location,event_date,ended_at,owner_id)')
        .order('event_id')
        .range(a, b),
    )) as unknown as ListedFundraiser[];
    const owners = [...new Set(listed.map((r) => r.events.owner_id).filter((id): id is string => !!id))];
    const names = new Map<string, string>();
    for (let i = 0; i < owners.length; i += 200) {
      const rows = value(
        await db.from('ocean_profiles').select('id,display_name').in('id', owners.slice(i, i + 200)),
      ) as { id: string; display_name: string | null }[];
      for (const p of rows) names.set(p.id, p.display_name ?? '');
    }
    const rows = await Promise.all(
      listed.map(async ({ event_id, goal_vnd, events: e }): Promise<OpenFundraiser> => {
        const totals = value(await db.rpc('event_fundraiser_progress', { target: event_id })) as Progress[] | null;
        return {
          event_id,
          title: e.title,
          category: e.category,
          cover_path: e.cover_path,
          location: e.location,
          event_date: e.event_date,
          ended_at: e.ended_at,
          organizer_name: (e.owner_id && names.get(e.owner_id)) || '',
          goal_vnd,
          ...(totals?.[0] ?? noProgress),
        };
      }),
    );
    return orderFundraisers(rows);
  }, 'public'),
);
/** Row shape of GET /events/donations/mine, the same in both backends. */
export function myDonation(row: {
  id: string;
  event_id: string;
  amount_vnd: number;
  status: string;
  transfer_code: string;
  created_at: string;
  events: { title: string; location: string } | null;
}) {
  const { events: event, ...rest } = row;
  return {
    id: rest.id,
    event_id: rest.event_id,
    event_title: event?.title ?? '',
    event_location: event?.location ?? '',
    amount_vnd: rest.amount_vnd,
    status: rest.status,
    transfer_code: rest.transfer_code,
    created_at: rest.created_at,
  };
}
fundraisers.get(
  '/events/donations/mine',
  route(async (db, _req, uid) => {
    const rows = await allPages((a, b) =>
      db
        .from('event_donations')
        .select('id,event_id,amount_vnd,status,transfer_code,created_at,events(title,location)')
        .eq('donor_id', uid)
        .order('created_at', { ascending: false })
        .order('id')
        .range(a, b),
    );
    return (rows as unknown as Parameters<typeof myDonation>[0][]).map(myDonation);
  }),
);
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
