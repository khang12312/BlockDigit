import axios from 'axios';
import Cookies from 'js-cookie';
import { APP_CONFIG } from '@/config/env';

// Create axios instance with auth
const profileAPI = axios.create({
  baseURL: APP_CONFIG.apiBaseUrl,
});

// Add token to requests
profileAPI.interceptors.request.use((config) => {
  const token = Cookies.get('accessToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export interface UpdateProfileData {
  firstName?: string;
  lastName?: string;
  username?: string;
  phoneNumber?: string;
  country?: string;
}

export interface ChangePasswordData {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export const profileService = {
  // Get user profile
  getProfile: async () => {
    const response = await profileAPI.get('/users/profile');
    return response.data;
  },

  // Update user profile
  updateProfile: async (data: UpdateProfileData) => {
    const response = await profileAPI.put('/users/profile', data);
    return response.data;
  },

  // Upload profile picture
  uploadProfilePicture: async (file: File) => {
    const formData = new FormData();
    formData.append('picture', file);
    
    const response = await profileAPI.post('/users/profile/picture', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  // Change password
  changePassword: async (data: ChangePasswordData) => {
    const response = await profileAPI.put('/users/profile/password', data);
    return response.data;
  },
};

