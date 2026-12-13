import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { EventModel } from '../src/models/Event';
import { bearer, createEvent, createUser, daysFromNow, eventPayload } from './helpers';

const app = createApp();
let adminToken: string;
let userToken: string;

beforeEach(async () => {
  adminToken = (await createUser('admin')).token;
  userToken = (await createUser('user')).token;
});

describe('GET /api/events', () => {
  it('requires a logged-in user', async () => {
    const res = await request(app).get('/api/events');

    expect(res.status).toBe(401);
  });

  it('lists only upcoming events, soonest first', async () => {
    await createEvent({ eventCode: 'LATER', dateTime: daysFromNow(20) });
    await createEvent({ eventCode: 'SOON', dateTime: daysFromNow(2) });
    await createEvent({ eventCode: 'PAST', dateTime: daysFromNow(-1) });

    const res = await request(app).get('/api/events').set(bearer(userToken));

    expect(res.status).toBe(200);
    expect(res.body.map((e: { eventCode: string }) => e.eventCode)).toEqual(['SOON', 'LATER']);
  });

  it('returns every required field with an "id" instead of "_id"', async () => {
    await createEvent();

    const res = await request(app).get('/api/events').set(bearer(userToken));

    expect(res.body[0]).toMatchObject({
      id: expect.any(String),
      eventCode: 'ROCK-2027',
      name: 'Rock Night',
      venue: 'NSCI Dome, Mumbai',
      category: 'concert',
      dateTime: expect.any(String),
      ticketPrice: 1499,
      seatsAvailable: 100,
    });
    expect(res.body[0]._id).toBeUndefined();
  });
});

describe('POST /api/events', () => {
  it('lets an admin add an event and stores the code in upper case', async () => {
    const res = await request(app)
      .post('/api/events')
      .set(bearer(adminToken))
      .send(eventPayload({ eventCode: 'rock-2027' }));

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ id: expect.any(String), eventCode: 'ROCK-2027' });
    expect(await EventModel.countDocuments()).toBe(1);
  });

  it('blocks regular users with 403', async () => {
    const res = await request(app).post('/api/events').set(bearer(userToken)).send(eventPayload());

    expect(res.status).toBe(403);
    expect(await EventModel.countDocuments()).toBe(0);
  });

  it('rejects a duplicate event code, ignoring case, with a clear error', async () => {
    await createEvent({ eventCode: 'ROCK-2027' });

    const res = await request(app)
      .post('/api/events')
      .set(bearer(adminToken))
      .send(eventPayload({ eventCode: 'Rock-2027' }));

    expect(res.status).toBe(409);
    expect(res.body.message).toBe('Event code ROCK-2027 is already in use');
  });

  it.each([
    ['a missing name', { name: undefined }],
    ['an unknown category', { category: 'party' }],
    ['an invalid date', { dateTime: 'not-a-date' }],
    ['a negative price', { ticketPrice: -10 }],
    ['fractional seats', { seatsAvailable: 10.5 }],
  ])('rejects %s with 400', async (_label, overrides) => {
    const res = await request(app).post('/api/events').set(bearer(adminToken)).send(eventPayload(overrides));

    expect(res.status).toBe(400);
    expect(res.body.message).toEqual(expect.any(String));
  });
});

describe('PUT /api/events/:id', () => {
  it('lets an admin update details', async () => {
    const event = await createEvent();

    const res = await request(app)
      .put(`/api/events/${event.id}`)
      .set(bearer(adminToken))
      .send({ name: 'Rock Night Encore', ticketPrice: 1999 });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ name: 'Rock Night Encore', ticketPrice: 1999, eventCode: 'ROCK-2027' });
  });

  it('allows saving an event with its own unchanged code', async () => {
    const event = await createEvent();

    const res = await request(app)
      .put(`/api/events/${event.id}`)
      .set(bearer(adminToken))
      .send({ eventCode: 'ROCK-2027', name: 'Renamed' });

    expect(res.status).toBe(200);
  });

  it('rejects changing the code to one used by another event', async () => {
    await createEvent({ eventCode: 'TAKEN' });
    const event = await createEvent({ eventCode: 'MINE' });

    const res = await request(app).put(`/api/events/${event.id}`).set(bearer(adminToken)).send({ eventCode: 'taken' });

    expect(res.status).toBe(409);
    expect((await EventModel.findById(event.id))?.eventCode).toBe('MINE');
  });

  it('rejects an empty update', async () => {
    const event = await createEvent();

    const res = await request(app).put(`/api/events/${event.id}`).set(bearer(adminToken)).send({});

    expect(res.status).toBe(400);
  });

  it.each(['64b7f0c2a1b2c3d4e5f60718', 'not-an-id'])('returns 404 for unknown id %s', async (id) => {
    const res = await request(app).put(`/api/events/${id}`).set(bearer(adminToken)).send({ name: 'New name' });

    expect(res.status).toBe(404);
  });

  it('blocks regular users with 403', async () => {
    const event = await createEvent();

    const res = await request(app).put(`/api/events/${event.id}`).set(bearer(userToken)).send({ name: 'Hacked' });

    expect(res.status).toBe(403);
  });
});

describe('DELETE /api/events/:id', () => {
  it('lets an admin delete an event', async () => {
    const event = await createEvent();

    const res = await request(app).delete(`/api/events/${event.id}`).set(bearer(adminToken));

    expect(res.status).toBe(204);
    expect(await EventModel.findById(event.id)).toBeNull();
  });

  it('returns 404 for an unknown event', async () => {
    const res = await request(app).delete('/api/events/64b7f0c2a1b2c3d4e5f60718').set(bearer(adminToken));

    expect(res.status).toBe(404);
  });

  it('blocks regular users with 403', async () => {
    const event = await createEvent();

    const res = await request(app).delete(`/api/events/${event.id}`).set(bearer(userToken));

    expect(res.status).toBe(403);
    expect(await EventModel.findById(event.id)).not.toBeNull();
  });
});
