import { z } from 'zod';
import { EVENT_CATEGORIES } from '../models/Event';

const category = z.enum(EVENT_CATEGORIES, {
  errorMap: () => ({ message: `Category must be one of: ${EVENT_CATEGORIES.join(', ')}` }),
});

const eventFields = {
  eventCode: z
    .string({ required_error: 'Event code is required' })
    .trim()
    .min(2, 'Event code must be at least 2 characters')
    .max(20, 'Event code must be at most 20 characters')
    .transform((code) => code.toUpperCase()),
  name: z.string({ required_error: 'Name is required' }).trim().min(2, 'Name must be at least 2 characters'),
  venue: z.string({ required_error: 'Venue is required' }).trim().min(2, 'Venue must be at least 2 characters'),
  category,
  dateTime: z.coerce.date({ errorMap: () => ({ message: 'Enter a valid date and time' }) }),
  ticketPrice: z
    .number({ required_error: 'Ticket price is required', invalid_type_error: 'Ticket price must be a number' })
    .nonnegative('Ticket price cannot be negative'),
  seatsAvailable: z
    .number({ required_error: 'Seats available is required', invalid_type_error: 'Seats must be a number' })
    .int('Seats must be a whole number')
    .nonnegative('Seats cannot be negative'),
};

export const createEventSchema = z.object(eventFields);

export const updateEventSchema = z
  .object(eventFields)
  .partial()
  .refine((fields) => Object.keys(fields).length > 0, { message: 'Provide at least one field to update' });

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
