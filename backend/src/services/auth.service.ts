import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { UserModel, UserRole } from '../models/User';
import { AppError } from '../utils/AppError';
import { LoginInput, RegisterInput } from '../validators/auth.schemas';

const SALT_ROUNDS = 10;

export interface AuthTokenPayload {
  userId: string;
  role: UserRole;
}

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface AuthResult {
  user: PublicUser;
  token: string;
}

export function signToken(payload: AuthTokenPayload): string {
  return jwt.sign(payload, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn as jwt.SignOptions['expiresIn'],
  });
}

/** Throws if the token is malformed, expired or signed with another secret. */
export function verifyToken(token: string): AuthTokenPayload {
  const { userId, role } = jwt.verify(token, env.jwtSecret) as AuthTokenPayload;
  return { userId, role };
}

function toPublicUser(user: { _id: unknown; name: string; email: string; role: string }): PublicUser {
  return { id: String(user._id), name: user.name, email: user.email, role: user.role as UserRole };
}

export function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, SALT_ROUNDS);
}

function buildAuthResult(user: PublicUser): AuthResult {
  return { user, token: signToken({ userId: user.id, role: user.role }) };
}

export async function registerUser(input: RegisterInput): Promise<AuthResult> {
  const email = input.email.toLowerCase();

  if (await UserModel.exists({ email })) {
    throw new AppError(409, 'This email is already registered');
  }

  const password = await hashPassword(input.password);
  const user = await UserModel.create({ name: input.name, email, password });

  return buildAuthResult(toPublicUser(user));
}

export async function loginUser(input: LoginInput): Promise<AuthResult> {
  const user = await UserModel.findOne({ email: input.email.toLowerCase() }).select('+password');
  const passwordMatches = user ? await bcrypt.compare(input.password, user.password) : false;

  // Same message for "no such user" and "wrong password" so attackers cannot probe emails.
  if (!user || !passwordMatches) {
    throw new AppError(401, 'Invalid email or password');
  }

  return buildAuthResult(toPublicUser(user));
}
