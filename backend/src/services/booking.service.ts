import { isValidObjectId } from 'mongoose';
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

/** The user's bookings, newest first, with event details filled in. */
export async function listUserBookings(userId: string): Promise<BookingDocument[]> {
  return BookingModel.find({ user: userId }).sort({ bookedAt: -1 }).populate('event');
}

export async function cancelBooking(userId: string, bookingId: string): Promise<BookingDocument> {
  const booking = isValidObjectId(bookingId) ? await BookingModel.findById(bookingId) : null;
  if (!booking) {
    throw new AppError(404, 'Booking not found');
  }
  if (String(booking.user) !== userId) {
    throw new AppError(403, 'You can only cancel your own bookings');
  }
  if (booking.status === 'cancelled') {
    throw new AppError(400, 'This booking is already cancelled');
  }

  const event = await EventModel.findById(booking.event);
  if (!event) {
    throw new AppError(404, 'Event not found');
  }
  if (event.dateTime <= new Date()) {
    throw new AppError(400, 'This event has already started, so the booking can no longer be cancelled');
  }

  // Only flips a confirmed booking, so a double click cannot return the seats twice.
  const cancelled = await BookingModel.findOneAndUpdate(
    { _id: booking._id, status: 'confirmed' },
    { status: 'cancelled', cancelledAt: new Date() },
    { new: true },
  );
  if (!cancelled) {
    throw new AppError(400, 'This booking is already cancelled');
  }

  await EventModel.updateOne({ _id: event._id }, { $inc: { seatsAvailable: booking.tickets } });
  return cancelled.populate('event');
}
