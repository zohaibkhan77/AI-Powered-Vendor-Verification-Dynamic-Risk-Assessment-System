import axios from 'axios';

const API_BASE_URL = 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const vendorAPI = {
  // Register new vendor
  register: (vendorData) => api.post('/register_vendor', vendorData),
  
  // Get all vendors
  getAll: () => api.get('/vendors'),
  
  // Get vendor by ID
  getById: (id) => api.get(`/vendors/${id}`),
  
  // New methods for document verification
  uploadDocument: (vendorId, documentType, file) => {
    const formData = new FormData();
    formData.append('vendor_id', vendorId);
    formData.append('type', documentType);
    formData.append('file', file);
    
    return api.post('/upload_document', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  },
  
  verify: (vendorId, verificationData) => 
    api.post(`/verify_vendor/${vendorId}`, verificationData),
  
  getPendingVerification: () => 
    api.get('/vendors?status=pending'),
    
  // Update access overrides
  updateAccess: (vendorId, overrides) =>
    api.post(`/vendors/${vendorId}/access`, { overrides }),

  // Face Verification
  verifyFace: (selfieFile, idCardFile) => {
    const formData = new FormData();
    formData.append('selfie_image', selfieFile);
    formData.append('id_card_image', idCardFile);
    return api.post('/verify/face', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  },
};

export const riskAPI = {
  // Get access decision
  evaluateAccess: (decisionData) => api.post('/access_decision', decisionData),
};

export const logAPI = {
  // Get audit logs
  getLogs: (vendorId = null) => {
    const params = vendorId ? { vendor_id: vendorId } : {};
    return api.get('/logs', { params });
  },
};

export const modelAPI = {
  // Retrain model
  retrain: () => api.post('/retrain_model'),
};

export const pakistanAPI = {
  // NTN Verification
  verifyNTN: (ntn, businessName) => 
    api.post('/verify-pakistan-ntn', { ntn, business_name: businessName }),
  
  // Business Verification
  verifyBusiness: (businessName, city, sector) =>
    api.post('/verify-business', { business_name: businessName, city, sector }),
  
  // Sector Risk Calculation
  calculateSectorRisk: (sector, employeeCount, annualRevenue) =>
    api.post('/calculate-sector-risk', { sector, employee_count: employeeCount, annual_revenue: annualRevenue }),
  
  // Complete Verification
  completeVerification: (vendorData) =>
    api.post('/complete-vendor-verification', { vendor_data: vendorData }),
  
  // Get Statistics
  getStats: () => api.get('/pakistan-verification-stats'),
  
  // Get Pakistani Cities
  getCities: () => api.get('/pakistan-cities'),
  
  // Get Pakistani Sectors
  getSectors: () => api.get('/pakistan-sectors'),
};

export default api;


