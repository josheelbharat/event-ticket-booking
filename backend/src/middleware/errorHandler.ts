import { ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';
import { AppError } from '../utils/AppError';

const MONGO_DUPLICATE_KEY = 11000;

/** Single place that converts thrown errors into consistent JSON responses. */
export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof ZodError) {
    // The first problem becomes the headline message; every field's problems are listed too.
    res.status(400).json({
      message: err.issues[0]?.message ?? 'Invalid request',
      errors: err.flatten().fieldErrors,
    });
    return;
  }

  if (err instanceof AppError) {
    res.status(err.statusCode).json({ message: err.message });
    return;
  }

  if (err?.type === 'entity.parse.failed') {
    res.status(400).json({ message: 'Malformed JSON body' });
    return;
  }

  if (err?.code === MONGO_DUPLICATE_KEY) {
    res.status(409).json({ message: 'A record with the same unique value already exists' });
    return;
  }

  console.error(err);
  res.status(500).json({ message: 'Internal server error' });
};
