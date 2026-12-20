import { describe, it, expect } from 'vitest';
import request from 'supertest';
import app from '../app.js';
import User from '../models/User.js';
import { ROLES } from '../config/constants.js';

async function createAdminAgent() {
  await User.create({
    name: 'CivicFix Admin',
    email: 'admin.test@example.com',
    password: 'AdminPassword123!',
    role: ROLES.ADMIN,
  });

  const agent = request.agent(app);
  const res = await agent.post('/api/auth/login').send({
    email: 'admin.test@example.com',
    password: 'AdminPassword123!',
  });
  expect(res.status).toBe(200);
  return agent;
}

async function createCitizenAgent() {
  const agent = request.agent(app);
  const res = await agent.post('/api/auth/register').send({
    name: 'Citizen Tester',
    email: 'citizen.test@example.com',
    password: 'Password123!',
  });
  expect(res.status).toBe(201);
  return agent;
}

describe('Admin API (/api/admin)', () => {
  it('requires authentication before applying the admin role check', async () => {
    const res = await request(app).get('/api/admin/stats');

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('blocks citizens from accessing any administrative endpoint with 403', async () => {
    const citizenAgent = await createCitizenAgent();

    const statsRes = await citizenAgent.get('/api/admin/stats');
    expect(statsRes.status).toBe(403);

    const listRes = await citizenAgent.get('/api/admin/complaints');
    expect(listRes.status).toBe(403);
  });

  it('assigns departments, enforces valid status transitions, and maintains complete statusHistory', async () => {
    const citizenAgent = await createCitizenAgent();
    const adminAgent = await createAdminAgent();

    const created = await citizenAgent.post('/api/complaints').send({
      title: 'Overflowing storm drain near railway crossing',
      description: 'Blocked drainage grate is flooding the pedestrian footpath every evening.',
      category: 'Drainage',
      area: 'Station Road',
      address: 'Plot 12, Station Road West',
    });
    const complaintId = created.body.complaint.id;

    // Invalid jump: Submitted -> Resolved directly must be rejected
    const invalidJump = await adminAgent.patch(`/api/admin/complaints/${complaintId}/status`).send({
      status: 'Resolved',
      resolutionNotes: 'Trying to skip workflow',
    });
    expect(invalidJump.status).toBe(400);

    // Assign department (automatically transitions Submitted -> Assigned)
    const assignRes = await adminAgent.patch(`/api/admin/complaints/${complaintId}/assign`).send({
      department: 'Stormwater & Drainage',
      note: 'Dispatched ward drainage crew for inspection.',
    });
    expect(assignRes.status).toBe(200);
    expect(assignRes.body.complaint.status).toBe('Assigned');
    expect(assignRes.body.complaint.department).toBe('Stormwater & Drainage');

    // Assigned -> In Progress
    const inProgressRes = await adminAgent.patch(`/api/admin/complaints/${complaintId}/status`).send({
      status: 'In Progress',
      note: 'Desilting machine deployed on site.',
    });
    expect(inProgressRes.status).toBe(200);
    expect(inProgressRes.body.complaint.status).toBe('In Progress');

    // In Progress -> Resolved
    const resolvedRes = await adminAgent.patch(`/api/admin/complaints/${complaintId}/status`).send({
      status: 'Resolved',
      resolutionNotes: 'Drain cleared and new steel grate installed.',
    });
    expect(resolvedRes.status).toBe(200);
    expect(resolvedRes.body.complaint.status).toBe('Resolved');
    expect(resolvedRes.body.complaint.resolutionNotes).toContain('Drain cleared');
    expect(resolvedRes.body.complaint.statusHistory).toHaveLength(4);

    // Terminal state: Resolved -> In Progress must be rejected
    const revertRes = await adminAgent.patch(`/api/admin/complaints/${complaintId}/status`).send({
      status: 'In Progress',
    });
    expect(revertRes.status).toBe(400);
  });

  it('requires a mandatory rejection reason when rejecting a complaint', async () => {
    const citizenAgent = await createCitizenAgent();
    const adminAgent = await createAdminAgent();

    const created = await citizenAgent.post('/api/complaints').send({
      title: 'Garbage pile inside private apartment compound',
      description: 'Trash bins behind private residential wing have not been cleared.',
      category: 'Garbage',
      area: 'Lakeview',
      address: 'Building B, Lakeview Enclave',
    });
    const complaintId = created.body.complaint.id;

    // Missing rejection reason -> 400
    const missingReason = await adminAgent.patch(`/api/admin/complaints/${complaintId}/status`).send({
      status: 'Rejected',
    });
    expect(missingReason.status).toBe(400);

    // Valid rejection reason -> 200
    const validReject = await adminAgent.patch(`/api/admin/complaints/${complaintId}/status`).send({
      status: 'Rejected',
      rejectionReason: 'Issue is inside private housing society premises outside municipal jurisdiction.',
    });
    expect(validReject.status).toBe(200);
    expect(validReject.body.complaint.status).toBe('Rejected');
    expect(validReject.body.complaint.rejectionReason).toContain('private housing society');
  });

  it('computes real dashboard statistics from MongoDB collections', async () => {
    const citizenAgent = await createCitizenAgent();
    const adminAgent = await createAdminAgent();

    await citizenAgent.post('/api/complaints').send({
      title: 'Water pipeline leak on 4th Cross',
      description: 'Continuous drinking water leakage from underground main valve.',
      category: 'Water Supply',
      area: 'Indiranagar',
      address: '4th Cross, Near Water Tank',
    });

    const statsRes = await adminAgent.get('/api/admin/stats');
    expect(statsRes.status).toBe(200);
    expect(statsRes.body.stats.overview.total).toBe(1);
    expect(statsRes.body.stats.overview.submitted).toBe(1);
    const waterBucket = statsRes.body.stats.byCategory.find((c) => c.category === 'Water Supply');
    expect(waterBucket.count).toBe(1);
  });

  it('filters admin complaints by department alone and combined with search, category, and status', async () => {
    const citizenAgent = await createCitizenAgent();
    const adminAgent = await createAdminAgent();

    const drainCreated = await citizenAgent.post('/api/complaints').send({
      title: 'Blocked culvert near Market Square',
      description: 'Stormwater culvert is clogged and overflowing across the market lane.',
      category: 'Drainage',
      area: 'Market Square',
      address: '10 Market Square East',
    });
    const roadCreated = await citizenAgent.post('/api/complaints').send({
      title: 'Cracked asphalt near Market Square',
      description: 'Deep surface cracks damaging bikes along Market Square service road.',
      category: 'Roads',
      area: 'Market Square',
      address: '24 Market Square North',
    });

    await adminAgent.patch(`/api/admin/complaints/${drainCreated.body.complaint.id}/assign`).send({
      department: 'Stormwater & Drainage',
    });
    await adminAgent.patch(`/api/admin/complaints/${roadCreated.body.complaint.id}/assign`).send({
      department: 'Public Works & Roads',
    });

    // Department filter alone (includes '&' character)
    const deptOnly = await adminAgent.get(
      '/api/admin/complaints?department=' + encodeURIComponent('Stormwater & Drainage')
    );
    expect(deptOnly.status).toBe(200);
    expect(deptOnly.body.complaints).toHaveLength(1);
    expect(deptOnly.body.complaints[0].id).toBe(drainCreated.body.complaint.id);

    // Combined department + search + category + status (matching)
    const combinedMatch = await adminAgent.get(
      '/api/admin/complaints?' +
        new URLSearchParams({
          department: 'Stormwater & Drainage',
          search: 'Market Square',
          category: 'Drainage',
          status: 'Assigned',
        }).toString()
    );
    expect(combinedMatch.status).toBe(200);
    expect(combinedMatch.body.complaints).toHaveLength(1);
    expect(combinedMatch.body.complaints[0].id).toBe(drainCreated.body.complaint.id);

    // Combined filters with mismatched department return empty results
    const combinedMismatch = await adminAgent.get(
      '/api/admin/complaints?' +
        new URLSearchParams({
          department: 'Public Works & Roads',
          category: 'Drainage',
          status: 'Assigned',
        }).toString()
    );
    expect(combinedMismatch.status).toBe(200);
    expect(combinedMismatch.body.complaints).toHaveLength(0);
  });
});
