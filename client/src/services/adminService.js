import api from './api.js';

export const adminService = {
  async getDashboardStats() {
    const { data } = await api.get('/admin/stats');
    return data;
  },

  async getAllComplaints(params = {}) {
    const { data } = await api.get('/admin/complaints', { params });
    return data;
  },

  async updateComplaintStatus(id, payload) {
    const { data } = await api.patch(`/admin/complaints/${id}/status`, payload);
    return data;
  },

  async assignDepartment(id, payload) {
    const { data } = await api.patch(`/admin/complaints/${id}/assign`, payload);
    return data;
  },
};
