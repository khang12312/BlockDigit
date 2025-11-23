'use client';

import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { UnifiedNav } from './UnifiedNav';

interface TrustWalletLayoutProps {
  children: React.ReactNode;
  showBalance?: boolean;
  balance?: number;
  onBalanceToggle?: () => void;
}

export function TrustWalletLayout({ 
  children, 
  showBalance = true, 
  balance = 0,
  onBalanceToggle 
}: TrustWalletLayoutProps) {
  return (
    <div className="min-h-screen bg-white dark:bg-[#0B0F1C] transition-colors duration-300">
      {/* Unified Navigation - Top on desktop, Bottom on mobile */}
      <UnifiedNav />

      {/* Main Content */}
      <main className="pt-16 md:pt-16 pb-20 md:pb-0">
        <div className="max-w-md md:max-w-7xl mx-auto px-4">
          {children}
        </div>
      </main>
    </div>
  );
}
