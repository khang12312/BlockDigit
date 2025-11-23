'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Wallet, Zap, Users, User, Bell, Settings, Eye, EyeOff, Package, Shield, ArrowLeftRight } from 'lucide-react';
import { motion } from 'framer-motion';
import { useAuth } from '@/contexts/AuthContext';
import { useState } from 'react';
import { BlockDigitLogo } from '@/components/common/BlockDigitLogo';

const baseNavItems = [
  { name: 'Home', href: '/dashboard', icon: Home },
  { name: 'Wallet', href: '/wallet', icon: Wallet },
  { name: 'Swap', href: '/swap', icon: ArrowLeftRight },
  { name: 'Packages', href: '/packages', icon: Package },
  { name: 'Mining', href: '/mining', icon: Zap },
  { name: 'Referrals', href: '/referrals', icon: Users },
  { name: 'Profile', href: '/profile', icon: User },
];

// Mobile nav items (bottom navigation)
const mobileNavItems = [
  { name: 'Home', href: '/dashboard', icon: Home },
  { name: 'Wallet', href: '/wallet', icon: Wallet },
  { name: 'Swap', href: '/swap', icon: ArrowLeftRight },
  { name: 'Packages', href: '/packages', icon: Package },
  { name: 'Mining', href: '/mining', icon: Zap },
  { name: 'Profile', href: '/profile', icon: User },
];

export function UnifiedNav() {
  const pathname = usePathname();
  const { user } = useAuth();
  const [balanceVisible, setBalanceVisible] = useState(true);

  // Add admin navigation if user is admin
  const desktopNavItems = user?.role === 'admin' 
    ? [...baseNavItems, { name: 'Admin', href: '/admin', icon: Settings }]
    : baseNavItems;

  return (
    <>
      {/* Desktop Top Navigation - Hidden on mobile */}
      <nav className="hidden md:block fixed top-0 left-0 right-0 z-50 bg-[#0B0F1C]/95 backdrop-blur-xl border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <div className="flex items-center gap-3">
              <BlockDigitLogo size="md" showText={true} href="/dashboard" variant="compact" />
              <p className="text-gray-400 text-xs hidden lg:block">{user?.username || 'User'}</p>
            </div>

            {/* Navigation Items */}
            <div className="flex items-center gap-1">
              {desktopNavItems.map((item) => {
                const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`relative px-4 py-2 rounded-xl transition-all duration-200 ${
                      isActive
                        ? 'bg-[#0EA5E9]/20 text-[#0EA5E9]'
                        : 'text-gray-400 hover:text-white hover:bg-white/5'
                    }`}
                  >
                    {isActive && (
                      <motion.div
                        layoutId="activeNav"
                        className="absolute inset-0 bg-[#0EA5E9]/20 rounded-xl"
                        transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                      />
                    )}
                    <div className="relative flex items-center gap-2">
                      <item.icon className="w-5 h-5" />
                      <span className="text-sm font-medium">{item.name}</span>
                    </div>
                  </Link>
                );
              })}
            </div>

            {/* Right Actions */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => setBalanceVisible(!balanceVisible)}
                className="p-2 rounded-xl bg-white/5 hover:bg-white/10 transition-colors"
                aria-label="Toggle balance visibility"
              >
                {balanceVisible ? (
                  <Eye className="w-5 h-5 text-gray-400" />
                ) : (
                  <EyeOff className="w-5 h-5 text-gray-400" />
                )}
              </button>
              <button 
                className="p-2 rounded-xl bg-white/5 hover:bg-white/10 transition-colors relative"
                aria-label="Notifications"
              >
                <Bell className="w-5 h-5 text-gray-400" />
                <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></span>
              </button>
              <Link 
                href="/profile"
                className="p-2 rounded-xl bg-white/5 hover:bg-white/10 transition-colors"
                aria-label="Settings"
              >
                <Settings className="w-5 h-5 text-gray-400" />
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Mobile Bottom Navigation - Hidden on desktop */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-[#0B0F1C]/95 backdrop-blur-xl border-t border-white/10">
        <div className="px-4 py-2">
          <div className="flex items-center justify-around">
            {mobileNavItems.map((item) => {
              const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="relative flex flex-col items-center justify-center py-2 px-4 rounded-xl transition-all duration-200"
                >
                  {isActive && (
                    <motion.div
                      layoutId="activeTab"
                      className="absolute inset-0 bg-[#0EA5E9]/20 rounded-xl"
                      transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                    />
                  )}
                  <item.icon
                    className={`w-6 h-6 mb-1 transition-colors ${
                      isActive ? 'text-[#0EA5E9]' : 'text-gray-400'
                    }`}
                  />
                  <span
                    className={`text-xs font-medium transition-colors ${
                      isActive ? 'text-[#0EA5E9]' : 'text-gray-400'
                    }`}
                  >
                    {item.name}
                  </span>
                  {isActive && (
                    <motion.div
                      className="absolute -top-1 w-1 h-1 bg-[#0EA5E9] rounded-full"
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                    />
                  )}
                </Link>
              );
            })}
          </div>
        </div>
      </nav>
    </>
  );
}

