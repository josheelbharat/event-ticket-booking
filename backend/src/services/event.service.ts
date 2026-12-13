import { isValidObjectId } from 'mongoose';
import { BookingModel } from '../models/Booking';
import { EventDocument, EventModel } from '../models/Event';
import { AppError } from '../utils/AppError';
import { escapeRegex } from '../utils/escapeRegex';
import { CreateEventInput, UpdateEventInput } from '../validators/event.schemas';
import { SearchEventsInput } from '../validators/event.schemas';

export async function findEventOrThrow(id: string): Promise<EventDocument> {
  const event = isValidObjectId(id) ? await EventModel.findById(id) : null;
  if (!event) {
    throw new AppError(404, 'Event not found');
  }
  return event;
}

async function assertEventCodeIsFree(eventCode: string, ignoreEventId?: string): Promise<void> {
  const filter = ignoreEventId ? { eventCode, _id: { $ne: ignoreEventId } } : { eventCode };
  if (await EventModel.exists(filter)) {
    throw new AppError(409, `Event code ${eventCode} is already in use`);
  }
}

/** Events that have not started yet, soonest first. */
export async function listUpcomingEvents(): Promise<EventDocument[]> {
  return EventModel.find({ dateTime: { $gt: new Date() } }).sort({ dateTime: 1 });
}

export async function createEvent(input: CreateEventInput): Promise<EventDocument> {
  await assertEventCodeIsFree(input.eventCode);
  return EventModel.create(input);
}

export async function updateEvent(id: string, input: UpdateEventInput): Promise<EventDocument> {
  const event = await findEventOrThrow(id);

  if (input.eventCode && input.eventCode !== event.eventCode) {
    await assertEventCodeIsFree(input.eventCode, id);
  }

  event.set(input);
  return event.save();
}

export async function deleteEvent(id: string): Promise<void> {
  const event = await findEventOrThrow(id);
  await event.deleteOne();

  // Tickets for a deleted event can no longer be used, so those bookings are cancelled.
  await BookingModel.updateMany(
    { event: event._id, status: 'confirmed' },
    { status: 'cancelled', cancelledAt: new Date() },
  );
}

/** Searches upcoming events. Text filters are partial and case-insensitive. */
export async function searchEvents(filters: SearchEventsInput): Promise<EventDocument[]> {
  const now = new Date();
  const from = filters.from && filters.from > now ? filters.from : now;
  const dateTime: Record<string, Date> = { $gte: from };
  if (filters.to) dateTime.$lte = filters.to;

  const query: Record<string, unknown> = { dateTime };
  if (filters.name) query.name = { $regex: escapeRegex(filters.name), $options: 'i' };
  if (filters.venue) query.venue = { $regex: escapeRegex(filters.venue), $options: 'i' };
  if (filters.category) query.category = filters.category;

  if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
    const ticketPrice: Record<string, number> = {};
    if (filters.minPrice !== undefined) ticketPrice.$gte = filters.minPrice;
    if (filters.maxPrice !== undefined) ticketPrice.$lte = filters.maxPrice;
    query.ticketPrice = ticketPrice;
  }

  return EventModel.find(query).sort({ dateTime: 1 });
}

export async function addSeats(id: string, seats: number): Promise<EventDocument> {
  const event = isValidObjectId(id)
    ? await EventModel.findByIdAndUpdate(id, { $inc: { seatsAvailable: seats } }, { new: true })
    : null;
  if (!event) {
    throw new AppError(404, 'Event not found');
  }
  return event;
}
