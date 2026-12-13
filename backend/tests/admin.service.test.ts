import { describe, expect, it } from 'vitest';
import { UserModel } from '../src/models/User';
import { ensureAdminUser } from '../src/services/admin.service';
import { loginUser } from '../src/services/auth.service';

const admin = { name: 'Admin', email: 'Admin@Example.com', password: 'admin-pass' };

describe('ensureAdminUser', () => {
  it('creates an admin who can log in when none exists', async () => {
    const result = await ensureAdminUser(admin);

    expect(result).toBe('created');
    const session = await loginUser({ email: 'admin@example.com', password: 'admin-pass' });
    expect(session.user.role).toBe('admin');
  });

  it('upgrades an existing user with that email to admin', async () => {
    await UserModel.create({ name: 'Already here', email: 'admin@example.com', password: 'x', role: 'user' });

    const result = await ensureAdminUser(admin);

    expect(result).toBe('promoted');
    expect((await UserModel.findOne({ email: 'admin@example.com' }))?.role).toBe('admin');
  });

  it('leaves an existing admin unchanged and does not create duplicates', async () => {
    await ensureAdminUser(admin);

    const result = await ensureAdminUser({ ...admin, password: 'a-new-password' });

    expect(result).toBe('unchanged');
    expect(await UserModel.countDocuments()).toBe(1);
  });
});
