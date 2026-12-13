import { Request, Response } from 'express';
import { loginUser, registerUser } from '../services/auth.service';
import { loginSchema, registerSchema } from '../validators/auth.schemas';

// Express 5 forwards rejected promises to the error handler, so no try/catch is needed.

export async function register(req: Request, res: Response): Promise<void> {
  const input = registerSchema.parse(req.body);
  res.status(201).json(await registerUser(input));
}

export async function login(req: Request, res: Response): Promise<void> {
  const input = loginSchema.parse(req.body);
  res.status(200).json(await loginUser(input));
}
