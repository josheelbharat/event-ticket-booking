import { BookingDocument, BookingModel } from '../models/Booking';
import { EventModel } from '../models/Event';
import { AppError } from '../utils/AppError';
import { findEventOrThrow } from './event.service';

const roundToPaise = (amount: number) => Math.round(amount * 100) / 100;

export async function bookTickets(userId: string, eventId: string, tickets: number): Promise<BookingDocument> {
  const event = await findEventOrThrow(eventId);
  const now = new Date();

  if (event.dateTime <= now) {
    throw new AppError(400, 'This event has already started and can no longer be booked');
  }
  if (tickets > event.seatsAvailable) {
    throw new AppError(
      400,
      event.seatsAvailable === 0 ? 'This event is sold out' : `Only ${event.seatsAvailable} seats are available`,
    );
  }

  // Conditional, atomic update: if two people race for the last seats, only one succeeds.
  const updated = await EventModel.findOneAndUpdate(
    { _id: event._id, seatsAvailable: { $gte: tickets }, dateTime: { $gt: now } },
    { $inc: { seatsAvailable: -tickets } },
    { new: true },
  );
  if (!updated) {
    throw new AppError(409, 'Those seats were just taken. Please try again.');
  }

  try {
    return await BookingModel.create({
      user: userId,
      event: updated._id,
      tickets,
      totalPrice: roundToPaise(updated.ticketPrice * tickets),
    });
  } catch (error) {
    // Give the seats back if the booking could not be saved.
    await EventModel.updateOne({ _id: updated._id }, { $inc: { seatsAvailable: tickets } });
    throw error;
  }
}
