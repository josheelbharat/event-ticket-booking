import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { UserModel } from '../src/models/User';
import { verifyToken } from '../src/services/auth.service';

const app = createApp();
const validUser = { name: 'Josheel', email: 'josheel@example.com', password: 'secret123' };

describe('POST /api/auth/register', () => {
  it('creates a user and returns a token without exposing the password', async () => {
    const res = await request(app).post('/api/auth/register').send(validUser);

    expect(res.status).toBe(201);
    expect(res.body.user).toMatchObject({ name: 'Josheel', email: 'josheel@example.com', role: 'user' });
    expect(res.body.user.password).toBeUndefined();
    expect(verifyToken(res.body.token)).toMatchObject({ userId: res.body.user.id, role: 'user' });
  });

  it('stores a hashed password, never the plain text', async () => {
    await request(app).post('/api/auth/register').send(validUser);

    const stored = await UserModel.findOne({ email: validUser.email }).select('+password');

    expect(stored?.password).toBeDefined();
    expect(stored?.password).not.toBe(validUser.password);
  });

  it('rejects an email that is already registered, ignoring case', async () => {
    await request(app).post('/api/auth/register').send(validUser);

    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...validUser, email: 'JOSHEEL@example.com' });

    expect(res.status).toBe(409);
    expect(res.body.message).toMatch(/already registered/i);
  });

  it('ignores a role sent by the client, so nobody can self-register as admin', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...validUser, role: 'admin' });

    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe('user');
  });

  it.each([
    ['a missing name', { email: 'a@b.com', password: 'secret123' }],
    ['an invalid email', { name: 'Josheel', email: 'not-an-email', password: 'secret123' }],
    ['a password shorter than 6 characters', { name: 'Josheel', email: 'a@b.com', password: '123' }],
  ])('rejects %s with 400', async (_label, body) => {
    const res = await request(app).post('/api/auth/register').send(body);

    expect(res.status).toBe(400);
    expect(res.body.message).toEqual(expect.any(String));
  });
});

describe('POST /api/auth/login', () => {
  beforeEach(async () => {
    await request(app).post('/api/auth/register').send(validUser);
  });

  it('returns the user and a token for valid credentials', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: validUser.email, password: validUser.password });

    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({ email: validUser.email, role: 'user' });
    expect(verifyToken(res.body.token).userId).toBe(res.body.user.id);
  });

  it('rejects a wrong password with 401', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: validUser.email, password: 'wrong-password' });

    expect(res.status).toBe(401);
    expect(res.body.message).toBe('Invalid email or password');
  });

  it('rejects an unknown email with the same message, so emails cannot be probed', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@example.com', password: validUser.password });

    expect(res.status).toBe(401);
    expect(res.body.message).toBe('Invalid email or password');
  });

  it('rejects a missing password with 400', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: validUser.email });

    expect(res.status).toBe(400);
  });
});
