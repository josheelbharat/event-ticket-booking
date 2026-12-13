import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { env } from '../src/config/env';
import { authenticate, requireAdmin } from '../src/middleware/auth';
import { errorHandler } from '../src/middleware/errorHandler';
import { signToken } from '../src/services/auth.service';

// A tiny app that exercises only the middleware, independent of any real route.
function buildTestApp() {
  const app = express();
  app.get('/protected', authenticate, (req, res) => {
    res.json({ user: req.user });
  });
  app.get('/admin-only', authenticate, requireAdmin, (_req, res) => {
    res.json({ ok: true });
  });
  app.use(errorHandler);
  return app;
}

const app = buildTestApp();
const userToken = signToken({ userId: 'user-1', role: 'user' });
const adminToken = signToken({ userId: 'admin-1', role: 'admin' });

describe('authenticate middleware', () => {
  it('rejects a request without a token', async () => {
    const res = await request(app).get('/protected');

    expect(res.status).toBe(401);
    expect(res.body.message).toBe('Authentication required');
  });

  it('rejects a malformed token', async () => {
    const res = await request(app).get('/protected').set('Authorization', 'Bearer not-a-real-token');

    expect(res.status).toBe(401);
    expect(res.body.message).toBe('Invalid or expired token');
  });

  it('rejects a token signed with a different secret', async () => {
    const forged = jwt.sign({ userId: 'user-1', role: 'admin' }, 'some-other-secret');

    const res = await request(app).get('/protected').set('Authorization', `Bearer ${forged}`);

    expect(res.status).toBe(401);
  });

  it('rejects an expired token', async () => {
    const expired = jwt.sign(
      { userId: 'user-1', role: 'user', exp: Math.floor(Date.now() / 1000) - 60 },
      env.jwtSecret,
    );

    const res = await request(app).get('/protected').set('Authorization', `Bearer ${expired}`);

    expect(res.status).toBe(401);
    expect(res.body.message).toBe('Invalid or expired token');
  });

  it('attaches the user from a valid token to the request', async () => {
    const res = await request(app).get('/protected').set('Authorization', `Bearer ${userToken}`);

    expect(res.status).toBe(200);
    expect(res.body.user).toEqual({ userId: 'user-1', role: 'user' });
  });
});

describe('requireAdmin middleware', () => {
  it('blocks a regular user with 403', async () => {
    const res = await request(app).get('/admin-only').set('Authorization', `Bearer ${userToken}`);

    expect(res.status).toBe(403);
    expect(res.body.message).toBe('Admin access required');
  });

  it('lets an admin through', async () => {
    const res = await request(app).get('/admin-only').set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true });
  });
});
