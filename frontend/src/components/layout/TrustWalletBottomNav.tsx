'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Wallet, Zap, Users, User } from 'lucide-react';
import { motion } from 'framer-motion';

const navItems = [
  { name: 'Home', href: '/dashboard', icon: Home },
  { name: 'Wallet', href: '/wallet', icon: Wallet },
  { name: 'Mining', href: '/mining', icon: Zap },
  { name: 'Referrals', href: '/referrals', icon: Users },
  { name: 'Profile', href: '/profile', icon: User },
];

export function TrustWalletBottomNav() {
  const pathname = usePathname();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-[#0B0F1C]/95 backdrop-blur-xl border-t border-white/10">
      <div className="max-w-md mx-auto px-4 py-2">
        <div className="flex items-center justify-around">
          {navItems.map((item) => {
            const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
            return (
              <Link
                key={item.name}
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
  );
}
