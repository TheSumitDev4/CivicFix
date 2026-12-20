import { describe, it, expect } from 'vitest';
import request from 'supertest';
import app from '../app.js';
import User from '../models/User.js';
import { setAuthCookie, clearAuthCookie } from '../utils/jwt.js';

describe('Authentication API (/api/auth)', () => {
  it('sets secure auth-cookie attributes by environment and clears with matching flags', () => {
    const originalNodeEnv = process.env.NODE_ENV;
    const originalSameSite = process.env.COOKIE_SAME_SITE;
    const cookieOptions = [];
    const clearedCookieOptions = [];
    const response = {
      cookie: (_name, _token, options) => cookieOptions.push(options),
      clearCookie: (_name, options) => clearedCookieOptions.push(options),
    };

    try {
      process.env.NODE_ENV = 'test';
      delete process.env.COOKIE_SAME_SITE;
      setAuthCookie(response, 'test-token');

      expect(cookieOptions[0]).toMatchObject({
        httpOnly: true,
        secure: false,
        sameSite: 'lax',
      });

      process.env.NODE_ENV = 'production';
      delete process.env.COOKIE_SAME_SITE;
      setAuthCookie(response, 'test-token');
      clearAuthCookie(response);

      expect(cookieOptions[1]).toMatchObject({
        httpOnly: true,
        secure: true,
        sameSite: 'none',
      });
      expect(clearedCookieOptions[0]).toMatchObject({
        httpOnly: true,
        secure: true,
        sameSite: 'none',
      });
    } finally {
      if (originalNodeEnv === undefined) {
        delete process.env.NODE_ENV;
      } else {
        process.env.NODE_ENV = originalNodeEnv;
      }
      if (originalSameSite === undefined) {
        delete process.env.COOKIE_SAME_SITE;
      } else {
        process.env.COOKIE_SAME_SITE = originalSameSite;
      }
    }
  });

  it('registers a citizen, sets an HTTP-only cookie, and never exposes password hashes', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Aarav Sharma',
      email: 'aarav@example.com',
      password: 'Password123!',
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.user.email).toBe('aarav@example.com');
    expect(res.body.user.role).toBe('citizen');
    expect(res.body.user.password).toBeUndefined();

    const cookies = res.headers['set-cookie'];
    expect(cookies).toBeDefined();
    expect(cookies.some((c) => c.startsWith('civicfix_token=') && c.includes('HttpOnly'))).toBe(true);
  });

  it('prevents privilege escalation on public registration when role="admin" is sent', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Sneaky User',
      email: 'sneaky@example.com',
      password: 'Password123!',
      role: 'admin',
    });

    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe('citizen');

    const dbUser = await User.findOne({ email: 'sneaky@example.com' });
    expect(dbUser.role).toBe('citizen');
  });

  it('rejects duplicate email registration with 409', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'First Citizen',
      email: 'dup@example.com',
      password: 'Password123!',
    });

    const res = await request(app).post('/api/auth/register').send({
      name: 'Second Citizen',
      email: 'dup@example.com',
      password: 'Password123!',
    });

    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
  });

  it('logs in an existing user, authenticates /me via cookie, and logs out cleanly', async () => {
    const agent = request.agent(app);

    await agent.post('/api/auth/register').send({
      name: 'Priya Nair',
      email: 'priya@example.com',
      password: 'Password123!',
    });

    const logoutRes = await agent.post('/api/auth/logout');
    expect(logoutRes.status).toBe(200);

    const meAfterLogout = await agent.get('/api/auth/me');
    expect(meAfterLogout.status).toBe(401);

    const loginRes = await agent.post('/api/auth/login').send({
      email: 'priya@example.com',
      password: 'Password123!',
    });
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.user.email).toBe('priya@example.com');
    expect(loginRes.body.user.password).toBeUndefined();

    const meRes = await agent.get('/api/auth/me');
    expect(meRes.status).toBe(200);
    expect(meRes.body.user.name).toBe('Priya Nair');
  });

  it('rejects invalid credentials with 401', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Rohan Mehta',
      email: 'rohan@example.com',
      password: 'Password123!',
    });

    const res = await request(app).post('/api/auth/login').send({
      email: 'rohan@example.com',
      password: 'WrongPassword!',
    });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('rejects a malformed auth cookie when accessing a protected route', async () => {
    const res = await request(app)
      .get('/api/auth/me')
      .set('Cookie', 'civicfix_token=invalid-token');

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });
});
