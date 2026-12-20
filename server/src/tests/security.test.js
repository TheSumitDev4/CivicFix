import { describe, it, expect } from 'vitest';
import request from 'supertest';
import app from '../app.js';
import User from '../models/User.js';
import Complaint from '../models/Complaint.js';
import { ROLES } from '../config/constants.js';
import { seedAdminAccount } from '../services/seedAdmin.js';
import { assertSafeTestDatabaseUri } from './setup.js';

describe('Security Controls: Admin Seeding, Test DB Guard, Upload Validation, CORS & Query Hardening', () => {
  it('provisions an initial admin safely and stays idempotent on repeated execution', async () => {
    const first = await seedAdminAccount({
      name: 'Municipal Admin',
      email: 'ops.admin@civic-ward.org',
      password: 'UniqueOpsPassword947',
    });
    expect(first.status).toBe('created');

    const dbAdmin = await User.findOne({ email: 'ops.admin@civic-ward.org' }).select('+password');
    expect(dbAdmin).not.toBeNull();
    expect(dbAdmin.role).toBe(ROLES.ADMIN);
    expect(dbAdmin.password).not.toBe('UniqueOpsPassword947');
    expect(await dbAdmin.comparePassword('UniqueOpsPassword947')).toBe(true);

    const second = await seedAdminAccount({
      name: 'Municipal Admin',
      email: 'ops.admin@civic-ward.org',
      password: 'UniqueOpsPassword947',
    });
    expect(second.status).toBe('exists');
  });

  it('refuses known example and placeholder administrator credentials', async () => {
    await expect(
      seedAdminAccount({
        name: 'Default Admin',
        email: 'admin@example.com',
        password: 'UniqueOpsPassword947',
      })
    ).rejects.toThrow(/example or placeholder/i);

    await expect(
      seedAdminAccount({
        name: 'Default Admin',
        email: 'CHANGE_ME_ADMIN_EMAIL@example.com',
        password: 'UniqueOpsPassword947',
      })
    ).rejects.toThrow(/example or placeholder/i);

    await expect(
      seedAdminAccount({
        name: 'Default Admin',
        email: 'ops.admin@civic-ward.org',
        password: 'ReplaceWithStrongAdminPassword123!',
      })
    ).rejects.toThrow(/example or placeholder/i);

    await expect(
      seedAdminAccount({
        name: 'Default Admin',
        email: 'ops.admin@civic-ward.org',
        password: 'CHANGE_ME_SET_STRONG_ADMIN_PASSWORD',
      })
    ).rejects.toThrow(/example or placeholder/i);
  });

  it('refuses to run tests against non-test or matching MONGODB_URI databases', () => {
    expect(() =>
      assertSafeTestDatabaseUri(
        'mongodb+srv://u:p@cluster.example.net/civicfix?retryWrites=true',
        'mongodb+srv://u:p@cluster.example.net/civicfix?retryWrites=true'
      )
    ).toThrow(/must not match MONGODB_URI/i);

    expect(() =>
      assertSafeTestDatabaseUri('mongodb+srv://u:p@cluster.example.net/civicfix?retryWrites=true', '')
    ).toThrow(/dedicated test database/i);

    expect(() =>
      assertSafeTestDatabaseUri('mongodb://127.0.0.1:27017/', '')
    ).toThrow(/dedicated test database/i);

    expect(() =>
      assertSafeTestDatabaseUri('mongodb://127.0.0.1:27017/contest', '')
    ).toThrow(/dedicated test database/i);

    expect(
      assertSafeTestDatabaseUri('mongodb://127.0.0.1:27017/civicfix_test?retryWrites=true', '')
    ).toBe('civicfix_test');
  });

  it('refuses to silently promote an existing citizen account to admin', async () => {
    await User.create({
      name: 'Regular Citizen',
      email: 'citizen.conflict@civic-ward.org',
      password: 'CitizenPassword123!',
      role: ROLES.CITIZEN,
    });

    await expect(
      seedAdminAccount({
        name: 'Attempted Promotion',
        email: 'citizen.conflict@civic-ward.org',
        password: 'UniqueOpsPassword947',
      })
    ).rejects.toThrow(/Refusing to seed administrator/i);

    const stillCitizen = await User.findOne({ email: 'citizen.conflict@civic-ward.org' });
    expect(stillCitizen.role).toBe(ROLES.CITIZEN);
  });

  it('rejects weak administrator passwords during seeding', async () => {
    await expect(
      seedAdminAccount({
        name: 'Weak Admin',
        email: 'weak.admin@civic-ward.org',
        password: 'weak',
      })
    ).rejects.toThrow(/at least 10 characters/i);
  });

  it('rejects non-image uploads and spoofed image files with invalid magic bytes', async () => {
    const agent = request.agent(app);
    await agent.post('/api/auth/register').send({
      name: 'Upload Tester',
      email: 'upload.tester@civic-ward.org',
      password: 'Password123!',
    });

    // 1. Disallowed MIME type (.txt)
    const txtRes = await agent
      .post('/api/complaints')
      .field('title', 'Pothole near north gate')
      .field('description', 'Large pothole affecting two-wheelers near north gate entrance.')
      .field('category', 'Roads')
      .field('area', 'North Gate')
      .field('address', '12 North Gate Avenue')
      .attach('image', Buffer.from('not an image file at all'), {
        filename: 'malicious.txt',
        contentType: 'text/plain',
      });
    expect(txtRes.status).toBe(400);
    expect(txtRes.body.message).toMatch(/Unsupported file format/i);

    // 2. Spoofed MIME type (claims image/jpeg, contains plain text bytes)
    const spoofedRes = await agent
      .post('/api/complaints')
      .field('title', 'Pothole near south gate')
      .field('description', 'Large pothole affecting two-wheelers near south gate entrance.')
      .field('category', 'Roads')
      .field('area', 'South Gate')
      .field('address', '14 South Gate Avenue')
      .attach('image', Buffer.from('<html><script>alert(1)</script></html>'), {
        filename: 'spoofed.jpg',
        contentType: 'image/jpeg',
      });
    expect(spoofedRes.status).toBe(400);
    expect(spoofedRes.body.message).toMatch(/Invalid image file content/i);
  });

  it('enforces CORS origin allowlist dynamically from CLIENT_URL', async () => {
    const originalClientUrl = process.env.CLIENT_URL;
    process.env.CLIENT_URL = 'http://localhost:5173';

    try {
      const allowedRes = await request(app)
        .get('/api/health')
        .set('Origin', 'http://localhost:5173');
      expect(allowedRes.status).toBe(200);
      expect(allowedRes.headers['access-control-allow-origin']).toBe('http://localhost:5173');
      expect(allowedRes.headers['access-control-allow-credentials']).toBe('true');

      const blockedRes = await request(app)
        .get('/api/health')
        .set('Origin', 'https://evil-site.example');
      expect(blockedRes.status).toBe(403);
      expect(blockedRes.body.success).toBe(false);

      const agent = request.agent(app);
      const registerRes = await agent.post('/api/auth/register').send({
        name: 'CORS Regression Tester',
        email: 'cors.regression@civic-ward.org',
        password: 'Password123!',
      });
      expect(registerRes.status).toBe(201);

      const blockedMutation = await agent
        .post('/api/complaints')
        .set('Origin', 'https://evil-site.example')
        .send({
          title: 'Untrusted cross-origin report',
          description: 'This request must not create a complaint from an untrusted origin.',
          category: 'Roads',
          area: 'North Gate',
          address: '12 North Gate Avenue',
        });
      expect(blockedMutation.status).toBe(403);
      expect(await Complaint.countDocuments()).toBe(0);
    } finally {
      if (originalClientUrl === undefined) {
        delete process.env.CLIENT_URL;
      } else {
        process.env.CLIENT_URL = originalClientUrl;
      }
    }
  });

  it('handles malformed query-string objects safely without NoSQL injection', async () => {
    const res = await request(app).get('/api/complaints?area[$ne]=Injected&category[$gt]=');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.complaints)).toBe(true);
  });
});
