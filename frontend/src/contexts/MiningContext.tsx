'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { miningService } from '@/lib/api/mining';
import { useAuth } from './AuthContext';
import toast from 'react-hot-toast';

interface MiningStatus {
  isActive: boolean;
  hashRate: number;
  earnings: number;
  packages: any[];
}

interface MiningContextType {
  isActive: boolean;
  hashRate: number;
  earnings: number;
  packages: any[];
  isLoading: boolean;
  startMining: () => Promise<void>;
  stopMining: () => void;
  refreshStatus: () => Promise<void>;
}

const MiningContext = createContext<MiningContextType | undefined>(undefined);

export function MiningProvider({ children }: { children: React.ReactNode }) {
  const [isActive, setIsActive] = useState(false);
  const [hashRate, setHashRate] = useState(1.0);
  const [earnings, setEarnings] = useState(0);
  const [packages, setPackages] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const { isAuthenticated, user } = useAuth();

  // Load mining status when authenticated
  useEffect(() => {
    if (isAuthenticated && user) {
      refreshStatus();
    }
  }, [isAuthenticated, user]);

  const refreshStatus = async () => {
    try {
      setIsLoading(true);
      const [statusResponse, packagesResponse] = await Promise.all([
        miningService.getStatus(),
        miningService.getMyPackages(),
      ]);

      if (statusResponse.data.success) {
        const status = statusResponse.data.data;
        setIsActive(status.isActive || false);
        setHashRate(status.hashRate || 1.0);
        setEarnings(status.earnings || 0);
      }

      if (packagesResponse.data.success) {
        setPackages(packagesResponse.data.data || []);
      }
    } catch (error: any) {
      console.error('Mining status error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const startMining = async () => {
    try {
      setIsLoading(true);
      // Mining starts automatically when packages are purchased
      await refreshStatus();
      toast.success('Mining status updated');
    } catch (error: any) {
      console.error('Start mining error:', error);
      toast.error('Failed to update mining status');
    } finally {
      setIsLoading(false);
    }
  };

  const stopMining = () => {
    setIsActive(false);
    toast('Mining paused', { icon: 'ℹ️' });
  };

  const value: MiningContextType = {
    isActive,
    hashRate,
    earnings,
    packages,
    isLoading,
    startMining,
    stopMining,
    refreshStatus,
  };

  return (
    <MiningContext.Provider value={value}>
      {children}
    </MiningContext.Provider>
  );
}

export function useMining() {
  const context = useContext(MiningContext);
  if (context === undefined) {
    throw new Error('useMining must be used within a MiningProvider');
  }
  return context;
}
