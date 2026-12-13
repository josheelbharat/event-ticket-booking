import { UserModel } from '../models/User';
import { hashPassword } from './auth.service';

export type AdminSeedResult = 'created' | 'promoted' | 'unchanged';

/**
 * Makes sure an admin account exists. Creates it if missing, or upgrades an
 * existing user with that email to admin. An existing password is never changed.
 */
export async function ensureAdminUser(input: {
  name: string;
  email: string;
  password: string;
}): Promise<AdminSeedResult> {
  const email = input.email.trim().toLowerCase();
  const existing = await UserModel.findOne({ email });

  if (!existing) {
    await UserModel.create({
      name: input.name,
      email,
      password: await hashPassword(input.password),
      role: 'admin',
    });
    return 'created';
  }

  if (existing.role !== 'admin') {
    existing.role = 'admin';
    await existing.save();
    return 'promoted';
  }

  return 'unchanged';
}
