import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { EventModel } from '../src/models/Event';
import { bearer, createEvent, createUser, daysFromNow } from './helpers';

const app = createApp();
let user: { id: string; token: string };

const seatsOf = async (eventId: string) => (await EventModel.findById(eventId))?.seatsAvailable;

async function bookAs(token: string, eventId: string, tickets: number): Promise<string> {
  const res = await request(app).post(`/api/events/${eventId}/book`).set(bearer(token)).send({ tickets });
  return res.body.id;
}

const cancel = (bookingId: string, token = user.token) =>
  request(app).post(`/api/bookings/${bookingId}/cancel`).set(bearer(token));

beforeEach(async () => {
  user = await createUser();
});

describe('GET /api/bookings/me', () => {
  it('lists only my bookings, newest first, with event details', async () => {
    const first = await createEvent({ eventCode: 'FIRST', name: 'First Show' });
    const second = await createEvent({ eventCode: 'SECOND', name: 'Second Show' });
    const someoneElse = await createUser();
    await bookAs(user.token, first.id, 1);
    await bookAs(someoneElse.token, first.id, 3);
    await bookAs(user.token, second.id, 2);

    const res = await request(app).get('/api/bookings/me').set(bearer(user.token));

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(2);
    expect(res.body[0]).toMatchObject({ tickets: 2, event: { name: 'Second Show', eventCode: 'SECOND' } });
    expect(res.body[1]).toMatchObject({ tickets: 1, event: { name: 'First Show' } });
  });

  it('requires a logged-in user', async () => {
    const res = await request(app).get('/api/bookings/me');

    expect(res.status).toBe(401);
  });
});

describe('POST /api/bookings/:id/cancel', () => {
  it('cancels my booking and returns the tickets to the event', async () => {
    const event = await createEvent({ seatsAvailable: 10 });
    const bookingId = await bookAs(user.token, event.id, 3);

    const res = await cancel(bookingId);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: bookingId, status: 'cancelled', cancelledAt: expect.any(String) });
    expect(await seatsOf(event.id)).toBe(10);
  });

  it("does not let me cancel someone else's booking", async () => {
    const event = await createEvent({ seatsAvailable: 10 });
    const owner = await createUser();
    const bookingId = await bookAs(owner.token, event.id, 3);

    const res = await cancel(bookingId);

    expect(res.status).toBe(403);
    expect(await seatsOf(event.id)).toBe(7);
  });

  it('does not let a booking be cancelled twice', async () => {
    const event = await createEvent({ seatsAvailable: 10 });
    const bookingId = await bookAs(user.token, event.id, 3);
    await cancel(bookingId);

    const res = await cancel(bookingId);

    expect(res.status).toBe(400);
    expect(res.body.message).toBe('This booking is already cancelled');
    expect(await seatsOf(event.id)).toBe(10);
  });

  it('does not allow cancelling once the event has started', async () => {
    const event = await createEvent({ seatsAvailable: 10 });
    const bookingId = await bookAs(user.token, event.id, 3);
    await EventModel.updateOne({ _id: event._id }, { dateTime: daysFromNow(-1) });

    const res = await cancel(bookingId);

    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/already started/);
    expect(await seatsOf(event.id)).toBe(7);
  });

  it.each(['64b7f0c2a1b2c3d4e5f60718', 'not-an-id'])('returns 404 for unknown booking %s', async (id) => {
    const res = await cancel(id);

    expect(res.status).toBe(404);
  });
});

describe('Deleting an event', () => {
  it('cancels the confirmed bookings for it', async () => {
    const admin = await createUser('admin');
    const event = await createEvent();
    await bookAs(user.token, event.id, 2);

    await request(app).delete(`/api/events/${event.id}`).set(bearer(admin.token));
    const res = await request(app).get('/api/bookings/me').set(bearer(user.token));

    expect(res.body[0]).toMatchObject({ status: 'cancelled', event: null });
  });
});
