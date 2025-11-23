import axios from 'axios';
import { APP_CONFIG } from '@/config/env';

const API_URL = APP_CONFIG.apiBaseUrl;

// Create axios instance with auth interceptor
const miningAPI = axios.create({
  baseURL: `${API_URL}/mining`,
});

// Add token to requests from cookies
miningAPI.interceptors.request.use((config) => {
  // Get token from cookies (same as AuthContext)
  const token = document.cookie
    .split('; ')
    .find(row => row.startsWith('accessToken='))
    ?.split('=')[1];
    
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const miningService = {
  // Get all mining packages
  getPackages: () => miningAPI.get('/packages'),

  // Get packages by type
  getPackagesByType: (type: 'regular' | 'premium') => 
    miningAPI.get(`/packages/${type}`),

  // Get package by ID
  getPackageById: (packageId: string) => 
    miningAPI.get(`/packages/details/${packageId}`),

  // Get admin wallet address for network/token
  getAdminAddress: (network: string, tokenType: string = 'usdt') =>
    miningAPI.get('/admin-address', { params: { network, token_type: tokenType } }),

  // Purchase mining package
  purchasePackage: (data: {
    package_id: number;
    payment_method?: string;
    blockchain_network?: string;
    token_type?: string;
    user_wallet_address?: string;
  }) => miningAPI.post('/purchase', data),

  // Get user's mining packages
  getMyPackages: () => miningAPI.get('/my-packages'),

  // Get mining status
  getStatus: () => miningAPI.get('/status'),

  // Claim level reward
  claimReward: (miningId: string, level: number) =>
    miningAPI.post('/claim-reward', { miningId, level }),

  // Update level completion
  updateLevelCompletion: () => miningAPI.post('/update-level-completion'),

  // Pause mining
  pauseMining: (miningId: string) => miningAPI.post('/pause', { miningId }),

  // Resume mining
  resumeMining: (miningId: string) => miningAPI.post('/resume', { miningId }),

  // Cancel pending purchase request
  cancelPurchaseRequest: (requestId: number | string) => 
    miningAPI.delete(`/purchase/${requestId}`),

  // Get user's purchase requests
  getMyPurchases: () => miningAPI.get('/my-purchases'),
};
