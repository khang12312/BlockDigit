import axios from 'axios';
import { APP_CONFIG } from '@/config/env';

// Create axios instance with auth interceptor
const dashboardAPI = axios.create({
  baseURL: APP_CONFIG.apiBaseUrl,
});

// Add token to requests from cookies
dashboardAPI.interceptors.request.use((config) => {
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

export const dashboardService = {
  // Get complete dashboard data
  getDashboardData: async (userId: string) => {
    const [miningStatus, referralStats, userMiningPackages] = await Promise.all([
      dashboardAPI.get(`/mining/status`),
      dashboardAPI.get(`/referral/stats/${userId}`),
      dashboardAPI.get(`/mining/my-packages`)
    ]);

    return {
      mining: miningStatus.data.data,
      referrals: referralStats.data.data,
      packages: userMiningPackages.data.data
    };
  },

  // Get mining statistics
  getMiningStats: () => dashboardAPI.get('/mining/status'),

  // Get referral statistics
  getReferralStats: (userId: string) => dashboardAPI.get(`/referral/stats/${userId}`),

  // Get user's mining packages
  getUserPackages: () => dashboardAPI.get('/mining/my-packages'),

  // Calculate total investment
  calculateInvestment: (packages: any[]) => {
    return packages.reduce((total, pkg) => total + (pkg.investmentAmount || 0), 0);
  },

  // Calculate total mining earnings
  calculateMiningEarnings: (packages: any[]) => {
    return packages.reduce((total, pkg) => total + (pkg.totalEarnings || 0), 0);
  },

  // Calculate referral earnings
  calculateReferralEarnings: (levelCompletions: any) => {
    if (!levelCompletions) return 0;
    return (
      (levelCompletions.level1?.rewardDistributed || 0) +
      (levelCompletions.level2?.rewardDistributed || 0) +
      (levelCompletions.level3?.rewardDistributed || 0)
    );
  }
};
