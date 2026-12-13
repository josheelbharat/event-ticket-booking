import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { bearer, createEvent, createUser, daysFromNow } from './helpers';

const app = createApp();
let token: string;

const codesOf = (body: Array<{ eventCode: string }>) => body.map((event) => event.eventCode);
const search = (query: Record<string, string>) =>
  request(app).get('/api/events/search').query(query).set(bearer(token));

beforeEach(async () => {
  token = (await createUser()).token;
  await createEvent({ eventCode: 'ROCK', name: 'Rock Night', venue: 'NSCI Dome, Mumbai', category: 'concert', dateTime: daysFromNow(10), ticketPrice: 1499 });
  await createEvent({ eventCode: 'TECH', name: 'Tech Summit', venue: 'BIEC, Bengaluru', category: 'conference', dateTime: daysFromNow(20), ticketPrice: 3000 });
  await createEvent({ eventCode: 'DERBY', name: 'City Derby', venue: 'Salt Lake Stadium, Kolkata', category: 'sports', dateTime: daysFromNow(40), ticketPrice: 500 });
  await createEvent({ eventCode: 'OLD', name: 'Old Rock Show', venue: 'NSCI Dome, Mumbai', category: 'concert', dateTime: daysFromNow(-5), ticketPrice: 999 });
});

describe('GET /api/events/search', () => {
  it('requires a logged-in user', async () => {
    const res = await request(app).get('/api/events/search');

    expect(res.status).toBe(401);
  });

  it('matches part of the name, ignoring case', async () => {
    const res = await search({ name: 'rock' });

    expect(res.status).toBe(200);
    expect(codesOf(res.body)).toEqual(['ROCK']);
  });

  it('matches part of the venue', async () => {
    expect(codesOf((await search({ venue: 'stadium' })).body)).toEqual(['DERBY']);
  });

  it('filters by category', async () => {
    expect(codesOf((await search({ category: 'conference' })).body)).toEqual(['TECH']);
  });

  it('filters by date range', async () => {
    const res = await search({ from: daysFromNow(15).toISOString(), to: daysFromNow(45).toISOString() });

    expect(codesOf(res.body)).toEqual(['TECH', 'DERBY']);
  });

  it('filters by price range, inclusive', async () => {
    expect(codesOf((await search({ minPrice: '500', maxPrice: '1499' })).body)).toEqual(['ROCK', 'DERBY']);
  });

  it('combines filters', async () => {
    expect(codesOf((await search({ venue: 'mumbai', maxPrice: '2000' })).body)).toEqual(['ROCK']);
  });

  it('never returns events that have already started', async () => {
    expect(codesOf((await search({ category: 'concert' })).body)).toEqual(['ROCK']);
  });

  it('returns every upcoming event when no filters are given, ignoring empty ones', async () => {
    expect(codesOf((await search({ name: '', category: '' })).body)).toEqual(['ROCK', 'TECH', 'DERBY']);
  });

  it('treats special characters in text literally', async () => {
    expect((await search({ name: '.*' })).body).toEqual([]);
  });

  it.each([
    ['min price above max price', { minPrice: '2000', maxPrice: '100' }],
    ['an unknown category', { category: 'party' }],
    ['a non-numeric price', { minPrice: 'cheap' }],
  ])('rejects %s with 400', async (_label, query) => {
    const res = await search(query);

    expect(res.status).toBe(400);
    expect(res.body.message).toEqual(expect.any(String));
  });
});
