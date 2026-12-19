import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { pool } from '../src/db/pool.js';
import { signIn } from './helpers.js';
import { orderFundraisers } from '../src/modules/events/fundraiserFields.js';

const app = createApp();
let organizer: Record<string, string>, member: Record<string, string>, outsider: Record<string, string>;
beforeAll(async () => {
  organizer = await signIn(app, 'demo@ocean.local');
  member = await signIn(app, 'linh@ocean.local');
  outsider = await signIn(app, 'minh@ocean.local');
});
afterAll(() => pool.end());

describe('event donations by VietQR transfer', () => {
  let eventId = '';
  let donationId = '';
  const account = { bank_bin: '970422', account_number: '03 1234 5344', account_name: 'Trịnh Xuân Hòa', goal_vnd: 1000000 };

  it('lets the organizer attach their own bank account to the event', async () => {
    const created = await request(app)
      .post('/api/events')
      .set(organizer)
      .send({ title: 'Donation cleanup', location: 'Mỹ Khê', event_date: new Date(Date.now() + 86400000).toISOString() });
    eventId = created.body.id;
    const empty = await request(app).get(`/api/events/${eventId}/fundraiser`);
    expect(empty.body).toEqual({ fundraiser: null, progress: { raised_vnd: 0, pending_vnd: 0, supporters: 0 } });
    await request(app).put(`/api/events/${eventId}/fundraiser`).set(member).send(account).expect(403);
    const saved = await request(app).put(`/api/events/${eventId}/fundraiser`).set(organizer).send(account);
    expect(saved.status).toBe(200);
    expect(saved.body).toMatchObject({ account_number: '0312345344', account_name: 'TRINH XUAN HOA', goal_vnd: 1000000 });
    await request(app).put(`/api/events/${eventId}/fundraiser`).set(organizer).send({ ...account, bank_bin: '97' }).expect(400);
  });

  it('records a pending transfer once, even when the app retries', async () => {
    const donation = {
      id: crypto.randomUUID(),
      donor_name: 'Linh',
      amount_vnd: 200000,
      note: 'Cố lên!',
      transfer_code: 'OCPK7Q2XM',
    };
    const first = await request(app).post(`/api/events/${eventId}/donations`).set(member).send(donation);
    expect(first.status).toBe(201);
    expect(first.body).toMatchObject({ status: 'pending', transfer_code: 'OCPK7Q2XM' });
    const retry = await request(app).post(`/api/events/${eventId}/donations`).set(member).send(donation);
    expect(retry.status).toBe(200);
    expect(retry.body.id).toBe(first.body.id);
    donationId = first.body.id;
    const progress = await request(app).get(`/api/events/${eventId}/fundraiser`);
    expect(progress.body.progress).toEqual({ raised_vnd: 0, pending_vnd: 200000, supporters: 0 });
  });

  it('shows donations to the organizer and to each donor only', async () => {
    expect((await request(app).get(`/api/events/${eventId}/donations`).set(organizer)).body).toHaveLength(1);
    expect((await request(app).get(`/api/events/${eventId}/donations`).set(member)).body).toHaveLength(1);
    expect((await request(app).get(`/api/events/${eventId}/donations`).set(outsider)).body).toHaveLength(0);
  });

  it('counts money only after the organizer confirms it', async () => {
    await request(app).patch(`/api/events/donations/${donationId}`).set(member).send({ status: 'confirmed' }).expect(404);
    const confirmed = await request(app).patch(`/api/events/donations/${donationId}`).set(organizer).send({ status: 'confirmed' });
    expect(confirmed.body.status).toBe('confirmed');
    const cash = await request(app)
      .post(`/api/events/${eventId}/donations/manual`)
      .set(organizer)
      .send({ donor_name: 'Hộp tiền mặt', amount_vnd: 50000 });
    expect(cash.status).toBe(201);
    expect(cash.body).toMatchObject({ status: 'confirmed', manual: true });
    await request(app)
      .post(`/api/events/${eventId}/donations/manual`)
      .set(member)
      .send({ donor_name: 'Me', amount_vnd: 900000 })
      .expect(403);
    const progress = await request(app).get(`/api/events/${eventId}/fundraiser`);
    expect(progress.body.progress).toEqual({ raised_vnd: 250000, pending_vnd: 0, supporters: 2 });
  });

  it('lists events that take donations to everyone, with organizer and confirmed totals', async () => {
    const list = await request(app).get('/api/events/fundraisers');
    expect(list.status).toBe(200);
    const row = list.body.find((r: { event_id: string }) => r.event_id === eventId);
    expect(row).toMatchObject({
      title: 'Donation cleanup',
      location: 'Mỹ Khê',
      organizer_name: expect.any(String),
      goal_vnd: 1000000,
      raised_vnd: 250000,
      pending_vnd: 0,
      supporters: 2,
      ended_at: null,
    });
    expect(row.organizer_name).not.toBe('');
    expect(row).not.toHaveProperty('account_number');
  });

  it("lists each member's own donations across events", async () => {
    const mine = await request(app).get('/api/events/donations/mine').set(member);
    expect(mine.status).toBe(200);
    expect(mine.body).toEqual([
      expect.objectContaining({
        id: donationId,
        event_id: eventId,
        event_title: 'Donation cleanup',
        event_location: 'Mỹ Khê',
        amount_vnd: 200000,
        status: 'confirmed',
        transfer_code: 'OCPK7Q2XM',
      }),
    ]);
    expect(Object.keys(mine.body[0]).sort()).toEqual(
      ['amount_vnd', 'created_at', 'event_id', 'event_location', 'event_title', 'id', 'status', 'transfer_code'],
    );
    // The organizer's cash record names the organizer as donor; the outsider gave nothing.
    expect((await request(app).get('/api/events/donations/mine').set(outsider)).body).toEqual([]);
    await request(app).get('/api/events/donations/mine').expect(401);
  });

  it('keeps the records when the organizer turns donations off', async () => {
    await request(app).delete(`/api/events/${eventId}/fundraiser`).set(organizer).expect(200);
    const list = await request(app).get('/api/events/fundraisers');
    expect(list.body.some((r: { event_id: string }) => r.event_id === eventId)).toBe(false);
    expect((await request(app).get(`/api/events/${eventId}/fundraiser`)).body.fundraiser).toBeNull();
    expect((await request(app).get(`/api/events/${eventId}/donations`).set(organizer)).body).toHaveLength(2);
    await request(app)
      .post(`/api/events/${eventId}/donations`)
      .set(member)
      .send({ donor_name: 'Linh', amount_vnd: 10000, transfer_code: 'OCPAAAAAA' })
      .expect(403);
  });
});

describe('open fundraiser order', () => {
  it('puts upcoming events first, soonest first, then the rest newest first', () => {
    const now = Date.parse('2026-12-18T00:00:00Z');
    const row = (event_id: string, event_date: string, ended_at: string | null = null) => ({ event_id, event_date, ended_at });
    const ordered = orderFundraisers(
      [
        row('past-old', '2026-01-01T00:00:00Z'),
        row('later', '2027-02-01T00:00:00Z'),
        row('ended-early', '2026-12-20T00:00:00Z', '2026-12-17T00:00:00Z'),
        row('soon', '2026-12-19T00:00:00Z'),
        row('past-new', '2026-12-01T00:00:00Z'),
      ],
      now,
    );
    expect(ordered.map((r) => r.event_id)).toEqual(['soon', 'later', 'ended-early', 'past-new', 'past-old']);
  });
});
