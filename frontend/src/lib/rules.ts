import { Booking, EventItem } from '../types';

export type BlockReason = 'Started' | 'Sold out';

/** Why an event cannot be booked right now, or null if it can. Mirrors the API's rules. */
export function bookingBlockReason(
  event: Pick<EventItem, 'dateTime' | 'seatsAvailable'>,
  now: Date = new Date(),
): BlockReason | null {
  if (new Date(event.dateTime) <= now) return 'Started';
  if (event.seatsAvailable <= 0) return 'Sold out';
  return null;
}

/** A booking can be cancelled once, and only before its event starts. */
export function canCancel(booking: Pick<Booking, 'status' | 'event'>, now: Date = new Date()): boolean {
  return booking.status === 'confirmed' && booking.event !== null && new Date(booking.event.dateTime) > now;
}

/** Keeps the ticket picker on a whole number between 1 and the seats left. */
export function clampTickets(value: number, seatsAvailable: number): number {
  if (!Number.isFinite(value)) return 1;
  const max = Math.max(1, seatsAvailable);
  return Math.min(Math.max(1, Math.floor(value)), max);
}

export function totalPrice(ticketPrice: number, tickets: number): number {
  return Math.round(ticketPrice * tickets * 100) / 100;
}
