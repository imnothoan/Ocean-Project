import express from 'express';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';

// The hosted API forwards each query to Supabase under the caller's token. Replace the
// network client with a recorder so the query each route builds can be checked offline.
type Call = { table: string; steps: [string, unknown[]][] };
const calls: Call[] = [];
let rows: unknown[] = [];
// Answers by table, for routes that read more than one.
let answers: Record<string, unknown> = {};
type Chain = { [step: string]: (...args: unknown[]) => Chain };
function recorder(table: string): Chain {
  const call: Call = { table, steps: [] };
  calls.push(call);
  const chain: Chain = new Proxy(
    {},
    {
      get(_, name: string) {
        if (name === 'then')
          return (resolve: (v: unknown) => void) => resolve({ data: table in answers ? answers[table] : rows, error: null, status: 200 });
        return (...args: unknown[]) => {
          call.steps.push([name, args]);
          return chain;
        };
      },
    },
  );
  return chain;
}
const db = { from: recorder, rpc: (name: string, args: unknown) => recorder('rpc:' + name).select(args) };
vi.mock('../src/hosted/client.js', async (original) => ({
  ...(await original<typeof import('../src/hosted/client.js')>()),
  route:
    (action: (db: unknown, req: unknown, uid: string) => Promise<unknown>, _mode = 'member', status = 200) =>
    async (req: express.Request, res: express.Response) =>
      res.status(status).json(await action(db, req, 'member-1')),
}));
const { fundraisers } = await import('../src/hosted/fundraisers.js');
const app = express().use(express.json()).use('/api', fundraisers);

describe('hosted event donations', () => {
  it("reads only the caller's own donations, with the event they went to", async () => {
    calls.length = 0;
    rows = [
      {
        id: 'd1',
        event_id: 'e1',
        amount_vnd: 200000,
        status: 'confirmed',
        transfer_code: 'OCPK7Q2XM',
        created_at: '2026-12-18T00:00:00Z',
        events: { title: 'Beach day', location: 'Mỹ Khê' },
      },
    ];
    const res = await request(app).get('/api/events/donations/mine');
    expect(res.status).toBe(200);
    expect(res.body).toEqual([
      {
        id: 'd1',
        event_id: 'e1',
        event_title: 'Beach day',
        event_location: 'Mỹ Khê',
        amount_vnd: 200000,
        status: 'confirmed',
        transfer_code: 'OCPK7Q2XM',
        created_at: '2026-12-18T00:00:00Z',
      },
    ]);
    expect(calls[0].table).toBe('event_donations');
    expect(calls[0].steps).toContainEqual(['eq', ['donor_id', 'member-1']]);
    expect(calls[0].steps).toContainEqual(['order', ['created_at', { ascending: false }]]);
  });
});

describe('hosted open fundraisers', () => {
  it('joins each fundraiser with its event, organizer name and confirmed totals, upcoming first', async () => {
    calls.length = 0;
    const soon = new Date(Date.now() + 86400000).toISOString();
    const later = new Date(Date.now() + 5 * 86400000).toISOString();
    answers = {
      event_fundraisers: [
        {
          event_id: 'e-later',
          goal_vnd: 1000000,
          events: { title: 'Later', category: 'Cleanup', cover_path: null, location: 'Mỹ Khê', event_date: later, ended_at: null, owner_id: 'o1' },
        },
        {
          event_id: 'e-past',
          goal_vnd: null,
          events: { title: 'Past', category: 'Cleanup', cover_path: 'c.jpg', location: 'Sơn Trà', event_date: '2026-01-01T00:00:00Z', ended_at: null, owner_id: null },
        },
        {
          event_id: 'e-soon',
          goal_vnd: 500000,
          events: { title: 'Soon', category: 'Education', cover_path: null, location: 'Hàn River', event_date: soon, ended_at: null, owner_id: 'o1' },
        },
      ],
      ocean_profiles: [{ id: 'o1', display_name: 'Ocean Club' }],
      'rpc:event_fundraiser_progress': [{ raised_vnd: 100000, pending_vnd: 5000, supporters: 1 }],
    };
    const res = await request(app).get('/api/events/fundraisers');
    answers = {};
    expect(res.status).toBe(200);
    expect(res.body.map((r: { event_id: string }) => r.event_id)).toEqual(['e-soon', 'e-later', 'e-past']);
    expect(res.body[0]).toEqual({
      event_id: 'e-soon',
      title: 'Soon',
      category: 'Education',
      cover_path: null,
      location: 'Hàn River',
      event_date: soon,
      ended_at: null,
      organizer_name: 'Ocean Club',
      goal_vnd: 500000,
      raised_vnd: 100000,
      pending_vnd: 5000,
      supporters: 1,
    });
    expect(res.body[2].organizer_name).toBe('');
    expect(calls.filter((c) => c.table === 'rpc:event_fundraiser_progress')).toHaveLength(3);
    expect(calls.find((c) => c.table === 'ocean_profiles')!.steps).toContainEqual(['in', ['id', ['o1']]]);
  });
});
