'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { walletService, WalletBalanceData } from '@/lib/api/wallet';
import { useAuth } from './AuthContext';
import toast from 'react-hot-toast';

interface WalletContextType {
  isConnected: boolean;
  address: string | null;
  balance: WalletBalanceData | null;
  isLoading: boolean;
  connect: () => Promise<void>;
  disconnect: () => void;
  refreshBalance: () => Promise<void>;
}

const WalletContext = createContext<WalletContextType | undefined>(undefined);

export function WalletProvider({ children }: { children: React.ReactNode }) {
  const [isConnected, setIsConnected] = useState(false);
  const [address, setAddress] = useState<string | null>(null);
  const [balance, setBalance] = useState<WalletBalanceData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const { isAuthenticated, user } = useAuth();

  // Load wallet data when authenticated
  useEffect(() => {
    if (isAuthenticated && user) {
      connect();
    }
  }, [isAuthenticated, user]);

  const connect = async () => {
    try {
      setIsLoading(true);
      const response = await walletService.getBalance();
      
      if (response.success) {
        setBalance(response.data);
        setAddress(response.data.walletAddress);
        setIsConnected(true);
      }
    } catch (error: any) {
      console.error('Wallet connection error:', error);
      toast.error('Failed to load wallet data');
    } finally {
      setIsLoading(false);
    }
  };

  const disconnect = () => {
    setIsConnected(false);
    setAddress(null);
    setBalance(null);
  };

  const refreshBalance = async () => {
    if (!isAuthenticated) return;
    await connect();
  };

  const value: WalletContextType = {
    isConnected,
    address,
    balance,
    isLoading,
    connect,
    disconnect,
    refreshBalance,
  };

  return (
    <WalletContext.Provider value={value}>
      {children}
    </WalletContext.Provider>
  );
}

export function useWallet() {
  const context = useContext(WalletContext);
  if (context === undefined) {
    throw new Error('useWallet must be used within a WalletProvider');
  }
  return context;
}
