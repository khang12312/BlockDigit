import axios from 'axios';
import Cookies from 'js-cookie';
import { APP_CONFIG } from '@/config/env';

// Create axios instance with auth
const kycAPI = axios.create({
  baseURL: APP_CONFIG.apiBaseUrl,
});

// Add token to requests
kycAPI.interceptors.request.use((config) => {
  const token = Cookies.get('accessToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const kycService = {
  // Get KYC status
  getStatus: async () => {
    const response = await kycAPI.get('/kyc/status');
    return response.data;
  },

  // Submit KYC Level 1 (Basic Info)
  submit: async (data: {
    firstName: string;
    lastName: string;
    dateOfBirth: string;
    country: string;
    phoneNumber?: string;
  }) => {
    const response = await kycAPI.post('/kyc/submit', data);
    return response.data;
  },

  // Upload KYC documents
  upload: async (files: File[], documentType: string) => {
    const formData = new FormData();
    files.forEach((file) => {
      formData.append('documents', file);
    });
    formData.append('documentType', documentType);
    
    const response = await kycAPI.post('/kyc/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  // Get KYC requirements for a level
  getRequirements: async (level: number) => {
    const response = await kycAPI.get(`/kyc/requirements/${level}`);
    return response.data;
  },
};
