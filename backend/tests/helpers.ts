import { EventModel } from '../src/models/Event';
import { UserModel, UserRole } from '../src/models/User';
import { signToken } from '../src/services/auth.service';

const DAY_MS = 24 * 60 * 60 * 1000;

export const daysFromNow = (days: number) => new Date(Date.now() + days * DAY_MS);

export const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });

let userCount = 0;

/** Creates a user directly in the database and returns a ready-to-use token. */
export async function createUser(role: UserRole = 'user') {
  userCount += 1;
  const user = await UserModel.create({
    name: `Test ${role} ${userCount}`,
    email: `${role}${userCount}@example.com`,
    password: 'not-used-in-these-tests',
    role,
  });
  const id = String(user._id);
  return { id, token: signToken({ userId: id, role }) };
}

export function eventPayload(overrides: Record<string, unknown> = {}) {
  return {
    eventCode: 'ROCK-2027',
    name: 'Rock Night',
    venue: 'NSCI Dome, Mumbai',
    category: 'concert',
    dateTime: daysFromNow(30).toISOString(),
    ticketPrice: 1499,
    seatsAvailable: 100,
    ...overrides,
  };
}

/** Inserts an event directly, bypassing the API (useful for past events). */
export async function createEvent(overrides: Record<string, unknown> = {}) {
  return EventModel.create(eventPayload(overrides));
}
