import { isValidObjectId } from 'mongoose';
import { EventDocument, EventModel } from '../models/Event';
import { AppError } from '../utils/AppError';
import { CreateEventInput, UpdateEventInput } from '../validators/event.schemas';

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
}
