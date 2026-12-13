import cors from 'cors';
import express from 'express';
import { env } from './config/env';
import { errorHandler } from './middleware/errorHandler';
import { authRouter } from './routes/auth.routes';
import { bookingsRouter } from './routes/bookings.routes';
import { eventsRouter } from './routes/events.routes';

/** Builds the Express app without starting a server, so tests can use it directly. */
export function createApp() {
  const app = express();

  app.use(cors({ origin: env.clientUrls }));
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  // Feature routes are mounted here.
  app.use('/api/auth', authRouter);
  app.use('/api/events', eventsRouter);
  app.use('/api/bookings', bookingsRouter);

  app.use((_req, res) => {
    res.status(404).json({ message: 'Route not found' });
  });

  app.use(errorHandler);

  return app;
}
