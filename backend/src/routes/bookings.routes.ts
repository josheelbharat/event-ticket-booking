import { Router } from 'express';
import * as bookings from '../controllers/bookings.controller';
import { authenticate } from '../middleware/auth';

export const bookingsRouter = Router();

bookingsRouter.use(authenticate);

bookingsRouter.get('/me', bookings.listMine);
bookingsRouter.post('/:id/cancel', bookings.cancel);
