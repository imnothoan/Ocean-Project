import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { pool } from '../src/db/pool.js';
import { ids, signIn } from './helpers.js';

const app = createApp();
let organizer: Record<string, string>, member: Record<string, string>, outsider: Record<string, string>;
beforeAll(async () => {
  organizer = await signIn(app, 'demo@ocean.local');
  member = await signIn(app, 'linh@ocean.local');
  outsider = await signIn(app, 'minh@ocean.local');
});
afterAll(() => pool.end());

describe('events', () => {
  let eventId = '';
  let registrationId = '';

  it('lists upcoming events for guests', async () => {
    const res = await request(app).get('/api/events');
    expect(res.status).toBe(200);
    expect(res.body.length).toBeGreaterThanOrEqual(3);
    const all = await request(app).get('/api/events?scope=all');
    expect(all.body.length).toBeGreaterThan(res.body.length);
  });

  it('lets only volunteer organizers create or edit events, and only the owner edits', async () => {
    await request(app).post('/api/events').set(member).send({ title: 'Nope', location: 'Mỹ Khê', event_date: new Date(Date.now() + 86400000).toISOString() }).expect(403);
  });

  it('creates an event owned by the organizer, editable only by them', async () => {
    const created = await request(app)
      .post('/api/events')
      .set(organizer)
      .send({ title: 'Test cleanup', location: 'Mỹ Khê', event_date: new Date(Date.now() + 86400000).toISOString(), capacity: 2, preparation: ['Gloves'] });
    expect(created.status).toBe(201);
    expect(created.body.owner_id).toBe(ids.demo);
    eventId = created.body.id;
    await request(app).patch(`/api/events/${eventId}`).set(member).send({ title: 'Mine now' }).expect(403);
    const edited = await request(app).patch(`/api/events/${eventId}`).set(organizer).send({ title: 'Test cleanup 2' });
    expect(edited.body.title).toBe('Test cleanup 2');
  });

  it('registers once, and the organizer approves', async () => {
    const send = () =>
      request(app).post(`/api/events/${eventId}/registrations`).set(member).send({ participant_name: 'Linh', participant_email: 'linh@ocean.local' });
    const first = await send();
    expect(first.status).toBe(201);
    expect((await send()).status).toBe(200);
    registrationId = first.body.id;
    await request(app).patch(`/api/events/registrations/${registrationId}`).set(member).send({ status: 'approved' }).expect(404);
    const approved = await request(app).patch(`/api/events/registrations/${registrationId}`).set(organizer).send({ status: 'approved' });
    expect(approved.body.status).toBe('approved');
    const seen = await request(app).get(`/api/events/${eventId}/participants`).set(organizer);
    expect(seen.body).toHaveLength(1);
  });

  it('checks in with the organizer code', async () => {
    const code = await request(app).get(`/api/events/${eventId}/checkin-code`).set(organizer);
    expect(code.body.code).toBeTruthy();
    await request(app).get(`/api/events/${eventId}/checkin-code`).set(member).expect(403);
    await request(app).post(`/api/events/${eventId}/checkin`).set(member).send({ code: 'wrong' }).expect(400);
    // The event is a day away, so check-in is not open yet even with the right code.
    await request(app).post(`/api/events/${eventId}/checkin`).set(member).send({ code: code.body.code }).expect(400);
    await request(app).patch(`/api/events/${eventId}`).set(organizer).send({ event_date: new Date(Date.now() + 600000).toISOString() }).expect(200);
    await request(app).post(`/api/events/${eventId}/checkin`).set(member).send({ code: code.body.code }).expect(200);
    const mine = await request(app).get('/api/events/checkins').set(member);
    expect(mine.body.some((c: { event_id: string }) => c.event_id === eventId)).toBe(true);
  });

  it('keeps the group chat to the team', async () => {
    await request(app).post(`/api/events/${eventId}/messages`).set(member).send({ body: 'Mình mang thêm bao' }).expect(201);
    await request(app).post(`/api/events/${eventId}/messages`).set(outsider).send({ body: 'Xin chào' }).expect(403);
    const read = await request(app).get(`/api/events/${eventId}/messages?direction=newest&limit=10`).set(organizer);
    expect(read.body[0].body).toBe('Mình mang thêm bao');
    // Polling for newer messages from the last one seen must not return it again.
    const last = read.body[0];
    const newer = await request(app)
      .get(`/api/events/${eventId}/messages?direction=later&cursor_created_at=${encodeURIComponent(last.created_at)}&cursor_id=${last.id}`)
      .set(organizer);
    expect(newer.body).toEqual([]);
    const hidden = await request(app).get(`/api/events/${eventId}/messages`).set(outsider);
    expect(hidden.body).toEqual([]);
    const team = await request(app).get(`/api/events/${eventId}/team`).set(member);
    expect(team.body[0].is_organizer).toBe(true);
  });

  it('saves feedback, packing items and recaps', async () => {
    await request(app).put(`/api/events/${eventId}/feedback`).set(member).send({ rating: 5, thoughts: 'Vui' }).expect(200);
    await request(app).put(`/api/events/${eventId}/feedback`).set(member).send({ rating: 4 }).expect(200);
    await request(app).put(`/api/events/${eventId}/packing/Gloves`).set(member).expect(204);
    expect((await request(app).get(`/api/events/${eventId}/packing`).set(member)).body).toEqual(['Gloves']);
    expect((await request(app).get(`/api/events/${eventId}/packing`).set(organizer)).body).toEqual([]);
    const counts = '/api/events/packing-counts';
    await request(app).get(counts).expect(401);
    expect((await request(app).get(counts).set(member).expect(200)).body[eventId]).toBe(1);
    expect((await request(app).get(counts).set(organizer).expect(200)).body[eventId]).toBeUndefined();
    await request(app).delete(`/api/events/${eventId}/packing/Gloves`).set(member).expect(204);
    expect((await request(app).get(counts).set(member).expect(200)).body[eventId]).toBeUndefined();
    await request(app).post(`/api/events/${eventId}/recaps`).set(member).send({ body: 'Not the organizer' }).expect(403);
    await request(app).post(`/api/events/${eventId}/recaps`).set(organizer).send({ body: 'Great day', total_kg: 12 }).expect(201);
    const recaps = await request(app).get(`/api/events/${eventId}/recaps`);
    expect(recaps.body[0].total_kg).toBe(12);
  });

  it('returns only personal check-ins and the latest measured team weight, including zero', async () => {
    const path = '/api/events/my-impact';
    await request(app).get(path).expect(401);
    const impact = async (headers: Record<string, string>) =>
      (await request(app).get(path).set(headers).expect(200)).body;
    const before = await impact(member);
    expect(before.count).toBe((await request(app).get('/api/events/checkins').set(member)).body.length);
    // A future check-in counts, but its weights are not eligible yet.
    const outsiderBefore = await impact(outsider);
    const yesterday = new Date(Date.now() - 86400000).toISOString();
    await pool.query('update public.events set event_date=$1 where id=$2', [yesterday, eventId]);
    const measured = await impact(member);
    expect(measured.readings).toHaveLength(before.readings.length + 1);
    expect(measured.readings).toContainEqual({ metric_date: yesterday.slice(0, 10), total_kg: 12 });
    for (const recap of [{ body: 'Corrected weighing', total_kg: 0 }, { body: 'Final notes' }])
      await request(app).post(`/api/events/${eventId}/recaps`).set(organizer).send(recap).expect(201);
    const corrected = await impact(member);
    expect(corrected.readings).toHaveLength(measured.readings.length);
    expect(corrected.readings).toContainEqual({ metric_date: yesterday.slice(0, 10), total_kg: 0 });
    expect(await impact(outsider)).toEqual(outsiderBefore);
  });
});
