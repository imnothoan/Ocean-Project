import express from 'express';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';

// The hosted API forwards each query to Supabase under the caller's token. Replace the
// network client with a recorder so the query each route builds can be checked offline.
type Call = { table: string; steps: [string, unknown[]][] };
const calls: Call[] = [];
let rows: unknown[] = [];
type Chain = { [step: string]: (...args: unknown[]) => Chain };
function recorder(table: string): Chain {
  const call: Call = { table, steps: [] };
  calls.push(call);
  const chain: Chain = new Proxy(
    {},
    {
      get(_, name: string) {
        if (name === 'then')
          return (resolve: (v: unknown) => void) => resolve({ data: rows, error: null, status: 200 });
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
