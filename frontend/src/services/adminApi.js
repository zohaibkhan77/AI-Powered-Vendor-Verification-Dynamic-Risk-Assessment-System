import api from './api';

// Admin-specific API endpoints
export const adminAPI = {
  // Get all vendors with full details
  getAllVendors: () => api.get('/vendors'),
  
  // Get vendor by ID with full details
  getVendor: (id) => api.get(`/vendors/${id}`),
  
  // Update vendor
  updateVendor: (id, data) => api.put(`/vendors/${id}`, data),
  
  // Delete vendor
  deleteVendor: (id) => api.delete(`/vendors/${id}`),
  
  // Verify vendor
  verifyVendor: (id, data) => api.post(`/verify_vendor/${id}`, data),
  
  // Get statistics
  getStats: () => api.get('/admin/stats'),
  
  // Export data
  exportVendors: (format = 'csv') => api.get(`/admin/export?vendor&format=${format}`),
  
  // Get risk analytics
  getRiskAnalytics: () => api.get('/admin/risk-analytics'),
  
  // Update settings
  updateSettings: (settings) => api.post('/admin/settings', settings),
  
  // Get audit logs with filters
  getAuditLogs: (filters = {}) => {
    return api.get('/logs', { params: filters });
  }
};

export default adminAPI;



