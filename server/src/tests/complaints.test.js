import { describe, it, expect } from 'vitest';
import request from 'supertest';
import app from '../app.js';

async function registerCitizenAgent(name, email) {
  const agent = request.agent(app);
  const res = await agent.post('/api/auth/register').send({
    name,
    email,
    password: 'Password123!',
  });
  expect(res.status).toBe(201);
  return { agent, user: res.body.user };
}

const sampleComplaint = {
  title: 'Large pothole near Main Street bus stop',
  description: 'Deep pothole causing traffic slowdown and water logging after light rain.',
  category: 'Roads',
  area: 'Green Park',
  address: '142 Main Street, opposite Community Library',
};

describe('Complaints API (/api/complaints)', () => {
  it('validates complaint payload on the backend and rejects invalid categories', async () => {
    const { agent } = await registerCitizenAgent('Neha Kulkarni', 'neha@example.com');

    const res = await agent.post('/api/complaints').send({
      title: 'Hi',
      description: 'Short',
      category: 'InvalidCategory',
      area: 'A',
      address: '123',
    });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(Array.isArray(res.body.errors)).toBe(true);
    expect(res.body.errors.length).toBeGreaterThanOrEqual(4);
  });

  it('creates a complaint with initial statusHistory and hides private reporter email publicly', async () => {
    const { agent } = await registerCitizenAgent('Neha Kulkarni', 'neha.private@example.com');

    const createRes = await agent.post('/api/complaints').send(sampleComplaint);
    expect(createRes.status).toBe(201);
    expect(createRes.body.complaint.status).toBe('Submitted');
    expect(createRes.body.complaint.statusHistory).toHaveLength(1);
    expect(createRes.body.complaint.statusHistory[0].status).toBe('Submitted');

    const publicRes = await request(app).get('/api/complaints');
    expect(publicRes.status).toBe(200);
    expect(publicRes.body.complaints).toHaveLength(1);
    expect(publicRes.body.complaints[0].reporterEmail).toBeUndefined();
    expect(publicRes.body.complaints[0].reporterName).toBe('Neha K.');
  });

  it('prevents citizens from editing or deleting another user’s complaint', async () => {
    const { agent: ownerAgent } = await registerCitizenAgent('Owner One', 'owner1@example.com');
    const { agent: otherAgent } = await registerCitizenAgent('Other Two', 'other2@example.com');

    const createRes = await ownerAgent.post('/api/complaints').send(sampleComplaint);
    const complaintId = createRes.body.complaint.id;

    const editRes = await otherAgent.put(`/api/complaints/${complaintId}`).send({
      title: 'Unauthorized edit attempt on complaint',
    });
    expect(editRes.status).toBe(403);

    const deleteRes = await otherAgent.delete(`/api/complaints/${complaintId}`);
    expect(deleteRes.status).toBe(403);

    const ownerEditRes = await ownerAgent.put(`/api/complaints/${complaintId}`).send({
      title: 'Updated pothole report near Main Street',
    });
    expect(ownerEditRes.status).toBe(200);
    expect(ownerEditRes.body.complaint.title).toBe('Updated pothole report near Main Street');
  });

  it('prevents duplicate upvotes atomically even under concurrent requests and allows removing upvote', async () => {
    const { agent: authorAgent } = await registerCitizenAgent('Author User', 'author@example.com');
    const { agent: voterAgent } = await registerCitizenAgent('Voter User', 'voter@example.com');

    const createRes = await authorAgent.post('/api/complaints').send(sampleComplaint);
    const complaintId = createRes.body.complaint.id;

    // Fire 3 concurrent upvote requests from the same citizen
    const [r1, r2, r3] = await Promise.all([
      voterAgent.post(`/api/complaints/${complaintId}/upvote`),
      voterAgent.post(`/api/complaints/${complaintId}/upvote`),
      voterAgent.post(`/api/complaints/${complaintId}/upvote`),
    ]);

    const statuses = [r1.status, r2.status, r3.status].sort();
    expect(statuses).toEqual([200, 409, 409]);

    const detailRes = await voterAgent.get(`/api/complaints/${complaintId}`);
    expect(detailRes.status).toBe(200);
    expect(detailRes.body.complaint.upvoteCount).toBe(1);
    expect(detailRes.body.complaint.hasUpvoted).toBe(true);

    const unvoteRes = await voterAgent.delete(`/api/complaints/${complaintId}/upvote`);
    expect(unvoteRes.status).toBe(200);
    expect(unvoteRes.body.upvoteCount).toBe(0);
    expect(unvoteRes.body.hasUpvoted).toBe(false);
  });

  it('supports search, category filtering, and personal complaint tracking', async () => {
    const { agent } = await registerCitizenAgent('Meera Joshi', 'meera@example.com');

    await agent.post('/api/complaints').send(sampleComplaint);
    await agent.post('/api/complaints').send({
      title: 'Broken streetlight on Oak Avenue',
      description: 'Three consecutive streetlights have been dark for over a week.',
      category: 'Streetlights',
      area: 'Oakwood',
      address: '88 Oak Avenue',
    });

    const filteredRes = await request(app).get('/api/complaints?category=Streetlights&search=Oak');
    expect(filteredRes.status).toBe(200);
    expect(filteredRes.body.complaints).toHaveLength(1);
    expect(filteredRes.body.complaints[0].category).toBe('Streetlights');

    const myRes = await agent.get('/api/complaints/my');
    expect(myRes.status).toBe(200);
    expect(myRes.body.complaints).toHaveLength(2);
    expect(myRes.body.summary.total).toBe(2);
    expect(myRes.body.summary.submitted).toBe(2);
  });
});
