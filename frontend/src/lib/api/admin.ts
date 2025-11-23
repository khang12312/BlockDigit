import axios from 'axios';
import { APP_CONFIG } from '@/config/env';

const API_URL = APP_CONFIG.apiBaseUrl;

// Create axios instance for admin API
const adminAPI = axios.create({
  baseURL: `${API_URL}/admin`,
});

// Add token to requests from cookies
adminAPI.interceptors.request.use((config) => {
  const token = document.cookie
    .split('; ')
    .find(row => row.startsWith('accessToken='))
    ?.split('=')[1];
    
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const adminService = {
  // Authentication
  login: (email: string, password: string) =>
    adminAPI.post('/login', { email, password }),

  // Dashboard
  getDashboard: () => adminAPI.get('/dashboard'),

  // Users
  getUsers: (params?: { page?: number; limit?: number; search?: string; status?: string; kycStatus?: string; role?: string }) =>
    adminAPI.get('/users', { params }),
  
  getUser: (userId: string | number) =>
    adminAPI.get(`/users/${userId}`),
  
  updateUser: (userId: string | number, updates: any) =>
    adminAPI.put(`/users/${userId}`, updates),
  
  suspendUser: (userId: string | number) =>
    adminAPI.post(`/users/${userId}/suspend`),
  
  activateUser: (userId: string | number) =>
    adminAPI.post(`/users/${userId}/activate`),
  
  deleteUser: (userId: string | number) =>
    adminAPI.delete(`/users/${userId}`),

  // Package Approvals (Mining Purchase Requests)
  getMiningApprovals: (status?: string, params?: { limit?: number; offset?: number; search?: string }) =>
    adminAPI.get('/plan-activation', { params: { status, ...params } }),
  
  approveMining: (id: string | number, data?: { start_date?: string; admin_notes?: string }) =>
    adminAPI.post(`/plan-activation/${id}/activate`, data || {}),
  
  rejectMining: (id: string | number, reason: string) =>
    adminAPI.put(`/plan-activation/${id}/reject`, { rejection_reason: reason }),
  
  getMiningRequest: (id: string | number) =>
    adminAPI.get(`/plan-activation/${id}`),

  // Mining Packages
  getMiningPackages: () =>
    adminAPI.get('/mining-packages'),
  
  createMiningPackage: (packageData: any) =>
    adminAPI.post('/mining-packages', packageData),
  
  updateMiningPackage: (packageId: string | number, packageData: any) =>
    adminAPI.put(`/mining-packages/${packageId}`, packageData),
  
  deleteMiningPackage: (packageId: string | number) =>
    adminAPI.delete(`/mining-packages/${packageId}`),

  // KYC
  getKYCDocuments: (status?: string) =>
    adminAPI.get('/kyc', { params: { status } }),
  
  approveKYC: (documentId: string | number) =>
    adminAPI.post(`/kyc/${documentId}/approve`),
  
  rejectKYC: (documentId: string | number, reason: string) =>
    adminAPI.post(`/kyc/${documentId}/reject`, { reason }),

  // Withdrawals
  getWithdrawals: (status?: string) =>
    adminAPI.get('/withdrawals', { params: { status } }),
  
  approveWithdrawal: (withdrawalId: string | number) =>
    adminAPI.post(`/withdrawals/${withdrawalId}/approve`),
  
  rejectWithdrawal: (withdrawalId: string | number, reason: string) =>
    adminAPI.post(`/withdrawals/${withdrawalId}/reject`, { reason }),

  // Conversion Rate
  getConversionRates: () =>
    adminAPI.get('/conversion-rates'),
  
  createConversionRate: (rateData: any) =>
    adminAPI.post('/conversion-rates', rateData),

  // Settings
  getSettings: () =>
    adminAPI.get('/settings'),
  
  updateSettings: (settings: Record<string, any>) =>
    adminAPI.put('/settings', settings),

  // Profile & Wallet
  getProfile: () =>
    adminAPI.get('/profile'),
  
  transfer: (data: { to_address: string; amount: number; network?: string; token_type?: string; notes?: string }) =>
    adminAPI.post('/transfer', data),
};

