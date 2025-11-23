'use client';

import { Suspense } from 'react';
import { MiraNavigation } from '@/components/layout/MiraNavigation';
import { MiraInspiredHero } from '@/components/landing/MiraInspiredHero';
import { TokenizationSection } from '@/components/landing/TokenizationSection';
import { CommunitySection } from '@/components/landing/CommunitySection';
import { Footer } from '@/components/layout/Footer';

function LoadingFallback() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900 flex items-center justify-center">
      <div className="text-center">
        <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
        <p className="text-white text-lg">Loading Mira-Inspired Experience...</p>
        <p className="text-gray-400 text-sm mt-2">Initializing next-generation blockchain interface</p>
      </div>
    </div>
  );
}

export default function MiraInspiredPage() {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <div className="min-h-screen bg-black">
        <MiraNavigation />
        <main>
          <MiraInspiredHero />
          <TokenizationSection />
          <CommunitySection />
        </main>
        <Footer />
      </div>
    </Suspense>
  );
}
