import { z } from 'zod';

const wholeNumber = (field: string, minimumMessage: string) =>
  z
    .number({ required_error: `${field} is required`, invalid_type_error: `${field} must be a number` })
    .int(`${field} must be a whole number`)
    .min(1, minimumMessage);

export const bookTicketsSchema = z.object({
  tickets: wholeNumber('Tickets', 'Book at least 1 ticket'),
});

export const addSeatsSchema = z.object({
  seats: wholeNumber('Seats', 'Add at least 1 seat'),
});
