import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { BookingModel } from '../src/models/Booking';
import { EventModel } from '../src/models/Event';
import { bearer, createEvent, createUser, daysFromNow } from './helpers';

const app = createApp();
let user: { id: string; token: string };
let adminToken: string;

const seatsOf = async (eventId: string) => (await EventModel.findById(eventId))?.seatsAvailable;
const book = (eventId: string, body: unknown, token = user.token) =>
  request(app).post(`/api/events/${eventId}/book`).set(bearer(token)).send(body as object);

beforeEach(async () => {
  user = await createUser();
  adminToken = (await createUser('admin')).token;
});

describe('POST /api/events/:id/book', () => {
  it('books tickets, stores a full booking record and reduces the seats', async () => {
    const event = await createEvent({ ticketPrice: 1499, seatsAvailable: 100 });

    const res = await book(event.id, { tickets: 2 });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      id: expect.any(String),
      user: user.id,
      event: event.id,
      tickets: 2,
      totalPrice: 2998,
      status: 'confirmed',
      bookedAt: expect.any(String),
    });
    expect(await seatsOf(event.id)).toBe(98);
  });

  it('works out the total in rupees and paise without rounding errors', async () => {
    const event = await createEvent({ ticketPrice: 499.99 });

    const res = await book(event.id, { tickets: 3 });

    expect(res.body.totalPrice).toBe(1499.97);
  });

  it('lets a user book every remaining seat', async () => {
    const event = await createEvent({ seatsAvailable: 4 });

    const res = await book(event.id, { tickets: 4 });

    expect(res.status).toBe(201);
    expect(await seatsOf(event.id)).toBe(0);
  });

  it.each([
    ['zero tickets', { tickets: 0 }],
    ['a negative number', { tickets: -2 }],
    ['a fraction', { tickets: 1.5 }],
    ['text', { tickets: 'two' }],
    ['a missing ticket count', {}],
  ])('rejects %s and leaves the seats unchanged', async (_label, body) => {
    const event = await createEvent({ seatsAvailable: 10 });

    const res = await book(event.id, body);

    expect(res.status).toBe(400);
    expect(res.body.message).toEqual(expect.any(String));
    expect(await seatsOf(event.id)).toBe(10);
    expect(await BookingModel.countDocuments()).toBe(0);
  });

  it('rejects more tickets than seats available with a clear error', async () => {
    const event = await createEvent({ seatsAvailable: 3 });

    const res = await book(event.id, { tickets: 4 });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Only 3 seats are available');
    expect(await seatsOf(event.id)).toBe(3);
  });

  it('rejects booking a sold-out event', async () => {
    const event = await createEvent({ seatsAvailable: 0 });

    const res = await book(event.id, { tickets: 1 });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe('This event is sold out');
  });

  it('rejects booking an event that has already started', async () => {
    const event = await createEvent({ dateTime: daysFromNow(-1), seatsAvailable: 10 });

    const res = await book(event.id, { tickets: 1 });

    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/already started/);
    expect(await seatsOf(event.id)).toBe(10);
  });

  it('never oversells when several people book the last seats at once', async () => {
    const event = await createEvent({ seatsAvailable: 5 });
    const others = await Promise.all([createUser(), createUser()]);

    const results = await Promise.all([
      book(event.id, { tickets: 2 }),
      book(event.id, { tickets: 2 }, others[0].token),
      book(event.id, { tickets: 2 }, others[1].token),
    ]);

    expect(results.filter((res) => res.status === 201)).toHaveLength(2);
    expect(await seatsOf(event.id)).toBe(1);
    expect(await BookingModel.countDocuments()).toBe(2);
  });

  it('returns 404 for an unknown event', async () => {
    const res = await book('64b7f0c2a1b2c3d4e5f60718', { tickets: 1 });

    expect(res.status).toBe(404);
  });

  it('requires a logged-in user', async () => {
    const event = await createEvent();

    const res = await request(app).post(`/api/events/${event.id}/book`).send({ tickets: 1 });

    expect(res.status).toBe(401);
  });
});

describe('POST /api/events/:id/add-seats', () => {
  it('lets an admin add seats', async () => {
    const event = await createEvent({ seatsAvailable: 100 });

    const res = await request(app).post(`/api/events/${event.id}/add-seats`).set(bearer(adminToken)).send({ seats: 50 });

    expect(res.status).toBe(200);
    expect(res.body.seatsAvailable).toBe(150);
  });

  it('blocks regular users with 403', async () => {
    const event = await createEvent({ seatsAvailable: 100 });

    const res = await request(app).post(`/api/events/${event.id}/add-seats`).set(bearer(user.token)).send({ seats: 50 });

    expect(res.status).toBe(403);
    expect(await seatsOf(event.id)).toBe(100);
  });

  it.each([0, -5, 2.5])('rejects %s seats with 400', async (seats) => {
    const event = await createEvent({ seatsAvailable: 100 });

    const res = await request(app).post(`/api/events/${event.id}/add-seats`).set(bearer(adminToken)).send({ seats });

    expect(res.status).toBe(400);
    expect(await seatsOf(event.id)).toBe(100);
  });

  it('returns 404 for an unknown event', async () => {
    const res = await request(app)
      .post('/api/events/64b7f0c2a1b2c3d4e5f60718/add-seats')
      .set(bearer(adminToken))
      .send({ seats: 5 });

    expect(res.status).toBe(404);
  });
});
