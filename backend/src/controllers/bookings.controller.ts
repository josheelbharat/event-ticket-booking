import { Request, Response } from 'express';
import { AuthTokenPayload } from '../services/auth.service';
import * as bookingService from '../services/booking.service';
import { AppError } from '../utils/AppError';
import { bookTicketsSchema } from '../validators/booking.schemas';

type WithId = Request<{ id: string }>;

function currentUser(req: Request<{ id?: string }>): AuthTokenPayload {
  if (!req.user) {
    throw new AppError(401, 'Authentication required');
  }
  return req.user;
}

export async function book(req: WithId, res: Response): Promise<void> {
  const { tickets } = bookTicketsSchema.parse(req.body);
  const booking = await bookingService.bookTickets(currentUser(req).userId, req.params.id, tickets);
  res.status(201).json(booking);
}

export async function listMine(req: Request, res: Response): Promise<void> {
  res.json(await bookingService.listUserBookings(currentUser(req).userId));
}

export async function cancel(req: WithId, res: Response): Promise<void> {
  res.json(await bookingService.cancelBooking(currentUser(req).userId, req.params.id));
}
