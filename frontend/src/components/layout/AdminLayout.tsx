'use client';

import { useState, useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard,
  Shield,
  FileCheck,
  DollarSign,
  Settings,
  LogOut,
  Menu,
  X,
  BarChart3,
  TrendingUp,
  Package,
  FileText
} from 'lucide-react';
import toast from 'react-hot-toast';

interface AdminLayoutProps {
  children: React.ReactNode;
}

const adminNavItems = [
  { name: 'Dashboard', href: '/admin/dashboard', icon: LayoutDashboard },
  { name: 'Package Approvals', href: '/admin/mining-approvals', icon: Package },
  { name: 'KYC Approval', href: '/admin/kyc', icon: FileCheck },
  { name: 'Profile & Wallet', href: '/admin/profile', icon: Shield },
  { name: 'Settings', href: '/admin/settings', icon: Settings },
];

export function AdminLayout({ children }: AdminLayoutProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  // Detect screen size and handle resize
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 1024); // lg breakpoint
      // On mobile, sidebar is closed by default
      if (window.innerWidth < 1024) {
        setSidebarOpen(false);
      } else {
        // On desktop, sidebar is open by default
        setSidebarOpen(true);
      }
    };

    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Close sidebar when route changes on mobile
  useEffect(() => {
    if (isMobile) {
      setSidebarOpen(false);
    }
  }, [pathname, isMobile]);

  const handleLogout = async () => {
    try {
      setIsLoggingOut(true);
      await logout();
      toast.success('Logged out successfully');
      router.push('/admin/login');
    } catch (error: any) {
      console.error('Logout error:', error);
      toast.error('Failed to logout');
    } finally {
      setIsLoggingOut(false);
    }
  };

  const isActive = (href: string) => {
    if (href === '/admin/dashboard') {
      return pathname === '/admin/dashboard' || pathname === '/admin';
    }
    return pathname?.startsWith(href);
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-[#0B0F1C]">
      {/* Header - Mobile and Tablet */}
      <header className="lg:hidden fixed top-0 left-0 right-0 z-50 bg-white dark:bg-[#0B0F1C] border-b border-gray-200 dark:border-white/10 shadow-sm">
        <div className="flex items-center justify-between px-4 py-3">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-white/5 transition-colors flex items-center justify-center"
            aria-label="Toggle menu"
          >
            {sidebarOpen ? (
              <X className="w-6 h-6 text-gray-700 dark:text-white" />
            ) : (
              <Menu className="w-6 h-6 text-gray-700 dark:text-white" />
            )}
          </motion.button>
          <h1 className="text-lg sm:text-xl font-bold text-gray-900 dark:text-white">
            Admin Panel
          </h1>
          <div className="w-10 flex items-center justify-end">
            {user && (
              <div className="w-8 h-8 rounded-full bg-gradient-to-r from-[#0EA5E9] to-purple-500 flex items-center justify-center">
                <span className="text-white text-xs font-semibold">
                  {user.username?.charAt(0).toUpperCase() || 'A'}
                </span>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Overlay for mobile */}
      {isMobile && sidebarOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 bg-black/50 z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <AnimatePresence>
        {/* Sidebar - Show on desktop by default, toggle on mobile */}
        {(!isMobile || sidebarOpen) && (
          <motion.aside
            key="sidebar"
            initial={isMobile ? { x: -256 } : { x: 0 }}
            animate={{ x: 0 }}
            exit={{ x: -256 }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed top-0 left-0 z-40 h-full w-64 bg-white dark:bg-[#0B0F1C] border-r border-gray-200 dark:border-white/10 shadow-xl lg:shadow-none"
          >
              <div className="flex flex-col h-full">
                {/* Logo/Header */}
                <div className="flex items-center justify-between p-4 sm:p-6 border-b border-gray-200 dark:border-white/10">
                  <div className="flex-1">
                    <h2 className="text-lg sm:text-xl font-bold text-gray-900 dark:text-white">
                      Admin Panel
                    </h2>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 truncate">
                      {user?.username || 'Administrator'}
                    </p>
                  </div>
                  {/* Desktop Toggle Button */}
                  <motion.button
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={() => setSidebarOpen(!sidebarOpen)}
                    className="hidden lg:flex p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-white/5 transition-colors"
                    aria-label="Toggle sidebar"
                  >
                    <Menu className="w-5 h-5 text-gray-700 dark:text-white" />
                  </motion.button>
                  {/* Mobile Close Button */}
                  <motion.button
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={() => setSidebarOpen(false)}
                    className="lg:hidden p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-white/5 transition-colors"
                    aria-label="Close menu"
                  >
                    <X className="w-5 h-5 text-gray-700 dark:text-white" />
                  </motion.button>
                </div>

                {/* Navigation */}
                <nav className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-1 scrollbar-thin scrollbar-thumb-gray-300 dark:scrollbar-thumb-gray-700 scrollbar-track-transparent">
                  {adminNavItems.map((item) => {
                    const Icon = item.icon;
                    const active = isActive(item.href);
                    return (
                      <motion.div
                        key={item.href}
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                      >
                        <Link
                          href={item.href}
                          onClick={() => {
                            if (isMobile) {
                              setSidebarOpen(false);
                            }
                          }}
                          className={`flex items-center gap-3 px-3 sm:px-4 py-2.5 sm:py-3 rounded-lg transition-all duration-200 ${
                            active
                              ? 'bg-gradient-to-r from-[#0EA5E9] to-purple-500 text-white shadow-lg'
                              : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/5'
                          }`}
                        >
                          <Icon className="w-5 h-5 flex-shrink-0" />
                          <span className="font-medium text-sm sm:text-base">{item.name}</span>
                        </Link>
                      </motion.div>
                    );
                  })}
                </nav>

                {/* Footer */}
                <div className="p-3 sm:p-4 border-t border-gray-200 dark:border-white/10">
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={handleLogout}
                    disabled={isLoggingOut}
                    className="w-full flex items-center gap-3 px-3 sm:px-4 py-2.5 sm:py-3 rounded-lg text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <LogOut className="w-5 h-5 flex-shrink-0" />
                    <span className="font-medium text-sm sm:text-base">
                      {isLoggingOut ? 'Logging out...' : 'Logout'}
                    </span>
                  </motion.button>
                </div>
              </div>
            </motion.aside>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <main
        className={`transition-all duration-300 ${
          !isMobile && sidebarOpen ? 'lg:pl-64' : !isMobile ? 'lg:pl-0' : ''
        } ${isMobile ? 'pt-16' : 'pt-0'}`}
      >
        <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full">
          {children}
        </div>
      </main>
    </div>
  );
}

