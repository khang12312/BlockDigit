'use client';

import { Suspense } from 'react';
import { CryptoDashboard } from '@/components/dashboard/CryptoDashboard';
import { MobileOptimized, MobileFallback } from '@/components/ui/MobileOptimized';

function LoadingFallback() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900 flex items-center justify-center">
      <div className="text-center">
        <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
        <p className="text-white text-lg">Loading 3D Crypto Universe...</p>
        <p className="text-gray-400 text-sm mt-2">Initializing Three.js scene</p>
      </div>
    </div>
  );
}

export default function Dashboard3DPage() {
  return (
    <MobileOptimized fallback={<MobileFallback />}>
      <Suspense fallback={<LoadingFallback />}>
        <CryptoDashboard />
      </Suspense>
    </MobileOptimized>
  );
}
