'use client';

import React, { createContext, useContext, useReducer, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Cookies from 'js-cookie';
import { authAPI } from '@/lib/api/auth';
import toast from 'react-hot-toast';

interface User {
  _id: string;
  email: string;
  username: string;
  firstName: string;
  lastName: string;
  fullName: string;
  walletAddress?: string;
  walletType: 'custodial' | 'non-custodial';
  investmentAmount: number;
  miningStatus: 'inactive' | 'active' | 'completed' | 'paused';
  hashRate: number;
  totalEarnings: number;
  availableBalance: number;
  balance?: number | string; // Account balance for purchases
  myReferralCode: string;
  referralLevel: number;
  totalReferrals: {
    level1: number;
    level2: number;
    level3: number;
  };
  levelCompletions: {
    level1: { completed: boolean; completedAt?: string; rewardAmount: number; rewardDistributed: number };
    level2: { completed: boolean; completedAt?: string; rewardAmount: number; rewardDistributed: number };
    level3: { completed: boolean; completedAt?: string; rewardAmount: number; rewardDistributed: number };
  };
  kycStatus: 'pending' | 'submitted' | 'approved' | 'rejected' | 'expired';
  kycLevel: number;
  isActive: boolean;
  isVerified: boolean;
  email_verified?: boolean;
  role: 'user' | 'super_admin' | 'payout_admin' | 'report_admin' | 'notification_admin' | 'admin' | 'moderator';
  directReferrals: any[];
  twoFactorEnabled: boolean;
  biometricEnabled: boolean;
  lastLogin?: string;
  profilePictureUrl?: string;
  profile_picture_url?: string;
  phone?: string;
  phoneNumber?: string;
  country?: string;
  deviceInfo?: {
    lastIP?: string;
    userAgent?: string;
  };
  createdAt: string;
  updatedAt: string;
}

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
}

type AuthAction =
  | { type: 'AUTH_START' }
  | { type: 'AUTH_SUCCESS'; payload: User }
  | { type: 'AUTH_FAILURE'; payload: string }
  | { type: 'LOGOUT' }
  | { type: 'UPDATE_USER'; payload: Partial<User> }
  | { type: 'CLEAR_ERROR' };

const initialState: AuthState = {
  user: null,
  isAuthenticated: false,
  isLoading: true,
  error: null,
};

function authReducer(state: AuthState, action: AuthAction): AuthState {
  switch (action.type) {
    case 'AUTH_START':
      return {
        ...state,
        isLoading: true,
        error: null,
      };
    case 'AUTH_SUCCESS':
      return {
        ...state,
        user: action.payload,
        isAuthenticated: true,
        isLoading: false,
        error: null,
      };
    case 'AUTH_FAILURE':
      return {
        ...state,
        user: null,
        isAuthenticated: false,
        isLoading: false,
        error: action.payload,
      };
    case 'LOGOUT':
      return {
        ...state,
        user: null,
        isAuthenticated: false,
        isLoading: false,
        error: null,
      };
    case 'UPDATE_USER':
      return {
        ...state,
        user: state.user ? { ...state.user, ...action.payload } : null,
      };
    case 'CLEAR_ERROR':
      return {
        ...state,
        error: null,
      };
    default:
      return state;
  }
}

interface AuthContextType extends AuthState {
  login: (email: string, password: string) => Promise<void>;
  register: (data: RegisterData) => Promise<void>;
  logout: () => void;
  refreshToken: () => Promise<void>;
  updateUser: (data: Partial<User>) => void;
  clearError: () => void;
}

interface RegisterData {
  email: string;
  username: string;
  password: string;
  firstName: string;
  lastName: string;
  phoneNumber?: string;
  referralCode?: string;
  country?: string;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(authReducer, initialState);
  const router = useRouter();

  // Check for existing token on mount
  useEffect(() => {
    const token = Cookies.get('accessToken');
    if (token) {
      loadUser();
    } else {
      dispatch({ type: 'AUTH_FAILURE', payload: 'No token found' });
    }
  }, []);

  const loadUser = async () => {
    try {
      dispatch({ type: 'AUTH_START' });
      const response = await authAPI.getProfile();
      dispatch({ type: 'AUTH_SUCCESS', payload: response.data.user });
    } catch (error: any) {
      console.error('Load user error:', error);
      Cookies.remove('accessToken');
      Cookies.remove('refreshToken');
      dispatch({ type: 'AUTH_FAILURE', payload: error.response?.data?.message || 'Failed to load user' });
    }
  };

  const login = async (email: string, password: string) => {
    try {
      dispatch({ type: 'AUTH_START' });
      
      const response = await authAPI.login({ login: email, password });
      const { user, tokens } = response.data;

      // Store tokens
      Cookies.set('accessToken', tokens.accessToken, { expires: 1 }); // 1 day
      Cookies.set('refreshToken', tokens.refreshToken, { expires: 7 }); // 7 days

      dispatch({ type: 'AUTH_SUCCESS', payload: user });
      toast.success('Login successful!');
      
      // Redirect based on role
      if (user.role === 'super_admin') {
        router.push('/admin/dashboard');
      } else if (user.role === 'payout_admin') {
        router.push('/admin/payouts');
      } else if (user.role === 'report_admin') {
        router.push('/admin/reports');
      } else if (user.role === 'notification_admin') {
        router.push('/admin/notifications');
      } else if (user.role === 'admin') {
        router.push('/admin/dashboard');
      } else {
        router.push('/dashboard');
      }
    } catch (error: any) {
      const message = error.response?.data?.message || 'Login failed';
      dispatch({ type: 'AUTH_FAILURE', payload: message });
      toast.error(message);
      throw error;
    }
  };

  const register = async (data: RegisterData) => {
    try {
      dispatch({ type: 'AUTH_START' });
      
      const response = await authAPI.register(data);
      const responseData: any = response.data;
      
      // Check if email verification is required
      if (responseData.requiresVerification) {
        dispatch({ type: 'AUTH_FAILURE', payload: null });
        toast.success('Registration successful! Please check your email for verification code.');
        router.push(`/auth/verify-email?email=${encodeURIComponent(responseData.email)}`);
        return;
      }

      // Old flow (if verification not required)
      const { user, tokens } = responseData;
      Cookies.set('accessToken', tokens.accessToken, { expires: 1 });
      Cookies.set('refreshToken', tokens.refreshToken, { expires: 7 });
      dispatch({ type: 'AUTH_SUCCESS', payload: user });
      toast.success('Registration successful!');
      router.push('/dashboard');
    } catch (error: any) {
      const message = error.response?.data?.message || 'Registration failed';
      dispatch({ type: 'AUTH_FAILURE', payload: message });
      toast.error(message);
      throw error;
    }
  };

  const logout = async () => {
    try {
      await authAPI.logout();
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      // Clear tokens and state
      Cookies.remove('accessToken');
      Cookies.remove('refreshToken');
      dispatch({ type: 'LOGOUT' });
      toast.success('Logged out successfully');
      router.push('/');
    }
  };

  const refreshToken = async () => {
    try {
      const refreshToken = Cookies.get('refreshToken');
      if (!refreshToken) {
        throw new Error('No refresh token');
      }

      const response = await authAPI.refreshToken(refreshToken);
      const { tokens } = response.data;

      Cookies.set('accessToken', tokens.accessToken, { expires: 1 });
      Cookies.set('refreshToken', tokens.refreshToken, { expires: 7 });
    } catch (error) {
      console.error('Token refresh error:', error);
      logout();
      throw error;
    }
  };

  const updateUser = (data: Partial<User>) => {
    dispatch({ type: 'UPDATE_USER', payload: data });
  };

  const clearError = () => {
    dispatch({ type: 'CLEAR_ERROR' });
  };

  const value: AuthContextType = {
    ...state,
    login,
    register,
    logout,
    refreshToken,
    updateUser,
    clearError,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
