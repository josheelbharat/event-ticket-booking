import { Request, Response } from 'express';
import * as eventService from '../services/event.service';
import { addSeatsSchema } from '../validators/booking.schemas';
import { createEventSchema, updateEventSchema } from '../validators/event.schemas';
import { searchEventsSchema } from '../validators/event.schemas';

type WithId = Request<{ id: string }>;

export async function listUpcoming(_req: Request, res: Response): Promise<void> {
  res.json(await eventService.listUpcomingEvents());
}

export async function create(req: Request, res: Response): Promise<void> {
  const input = createEventSchema.parse(req.body);
  res.status(201).json(await eventService.createEvent(input));
}

export async function update(req: WithId, res: Response): Promise<void> {
  const input = updateEventSchema.parse(req.body);
  res.json(await eventService.updateEvent(req.params.id, input));
}

export async function remove(req: WithId, res: Response): Promise<void> {
  await eventService.deleteEvent(req.params.id);
  res.status(204).send();
}

export async function search(req: Request, res: Response): Promise<void> {
  const filters = searchEventsSchema.parse(req.query);
  res.json(await eventService.searchEvents(filters));
}

export async function addSeats(req: WithId, res: Response): Promise<void> {
  const { seats } = addSeatsSchema.parse(req.body);
  res.json(await eventService.addSeats(req.params.id, seats));
}
