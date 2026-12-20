import api from './api.js';

export const complaintService = {
  async getPublicStats() {
    const { data } = await api.get('/complaints/stats/public');
    return data;
  },

  async getPublicComplaints(params = {}) {
    const { data } = await api.get('/complaints', { params });
    return data;
  },

  async getMyComplaints(params = {}) {
    const { data } = await api.get('/complaints/my', { params });
    return data;
  },

  async getComplaintById(id) {
    const { data } = await api.get(`/complaints/${id}`);
    return data;
  },

  async createComplaint(formData) {
    const { data } = await api.post('/complaints', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },

  async updateComplaint(id, formData) {
    const { data } = await api.put(`/complaints/${id}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },

  async deleteComplaint(id) {
    const { data } = await api.delete(`/complaints/${id}`);
    return data;
  },

  async upvoteComplaint(id) {
    const { data } = await api.post(`/complaints/${id}/upvote`);
    return data;
  },

  async removeUpvote(id) {
    const { data } = await api.delete(`/complaints/${id}/upvote`);
    return data;
  },
};
