import { Router } from 'express';
import * as bookings from '../controllers/bookings.controller';
import * as events from '../controllers/events.controller';
import { authenticate, requireAdmin } from '../middleware/auth';

export const eventsRouter = Router();

// Every events route needs a logged-in user.
eventsRouter.use(authenticate);

eventsRouter.get('/', events.listUpcoming);
eventsRouter.get('/search', events.search);
eventsRouter.post('/', requireAdmin, events.create);
eventsRouter.put('/:id', requireAdmin, events.update);
eventsRouter.delete('/:id', requireAdmin, events.remove);
eventsRouter.post('/:id/book', bookings.book);
eventsRouter.post('/:id/add-seats', requireAdmin, events.addSeats);
