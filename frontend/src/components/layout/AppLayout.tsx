'use client';

import { UnifiedNav } from './UnifiedNav';

interface AppLayoutProps {
  children: React.ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
  return (
    <div className="min-h-screen bg-[#0B0F1C]">
      {/* Unified Navigation - Shows top on desktop, bottom on mobile */}
      <UnifiedNav />

      {/* Main Content */}
      <main className="pt-16 md:pt-16 pb-20 md:pb-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {children}
        </div>
      </main>
    </div>
  );
}

