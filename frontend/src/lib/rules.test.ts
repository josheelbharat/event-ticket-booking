import { describe, expect, it } from 'vitest';
import { EventItem } from '../types';
import { bookingBlockReason, canCancel, clampTickets, totalPrice } from './rules';

const now = new Date('2026-12-12T10:00:00Z');
const future = '2026-12-20T18:00:00Z';
const past = '2026-12-01T18:00:00Z';

const eventAt = (dateTime: string): EventItem => ({
  id: 'e1',
  eventCode: 'ROCK',
  name: 'Rock Night',
  venue: 'NSCI Dome',
  category: 'concert',
  dateTime,
  ticketPrice: 1499,
  seatsAvailable: 10,
});

describe('bookingBlockReason', () => {
  it('allows booking a future event that has seats', () => {
    expect(bookingBlockReason({ dateTime: future, seatsAvailable: 5 }, now)).toBeNull();
  });

  it('blocks a sold-out event', () => {
    expect(bookingBlockReason({ dateTime: future, seatsAvailable: 0 }, now)).toBe('Sold out');
  });

  it('blocks an event that has started, even with seats left', () => {
    expect(bookingBlockReason({ dateTime: past, seatsAvailable: 5 }, now)).toBe('Started');
  });

  it('treats the exact start time as started', () => {
    expect(bookingBlockReason({ dateTime: now.toISOString(), seatsAvailable: 5 }, now)).toBe('Started');
  });
});

describe('canCancel', () => {
  it('allows cancelling a confirmed booking before the event', () => {
    expect(canCancel({ status: 'confirmed', event: eventAt(future) }, now)).toBe(true);
  });

  it('does not allow cancelling a booking twice', () => {
    expect(canCancel({ status: 'cancelled', event: eventAt(future) }, now)).toBe(false);
  });

  it('does not allow cancelling after the event starts', () => {
    expect(canCancel({ status: 'confirmed', event: eventAt(past) }, now)).toBe(false);
  });

  it('does not allow cancelling when the event was deleted', () => {
    expect(canCancel({ status: 'confirmed', event: null }, now)).toBe(false);
  });
});

describe('clampTickets', () => {
  it.each([
    [0, 10, 1],
    [-3, 10, 1],
    [2.7, 10, 2],
    [15, 10, 10],
    [Number.NaN, 10, 1],
    [3, 0, 1],
  ])('clampTickets(%s, %s) is %s', (value, seats, expected) => {
    expect(clampTickets(value, seats)).toBe(expected);
  });
});

describe('totalPrice', () => {
  it('multiplies without floating point noise', () => {
    expect(totalPrice(499.99, 3)).toBe(1499.97);
  });
});
