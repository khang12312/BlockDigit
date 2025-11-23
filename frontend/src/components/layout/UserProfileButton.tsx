'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { usePathname, useRouter } from 'next/navigation';
import { User, LogOut } from 'lucide-react';
import toast from 'react-hot-toast';

export function UserProfileButton() {
  const { isAuthenticated, user, logout } = useAuth();
  const { theme } = useTheme();
  const pathname = usePathname();
  const router = useRouter();
  const [showMenu, setShowMenu] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  // Hide on home page, auth pages, and admin pages
  const isAuthPage = pathname?.startsWith('/auth');
  const isAdminPage = pathname?.startsWith('/admin');
  if (!isAuthenticated || pathname === '/' || isAuthPage || isAdminPage) return null;

  const isDark = theme === 'dark';

  const handleLogout = async () => {
    try {
      setIsLoggingOut(true);
      await logout();
      toast.success('Logged out successfully');
      router.push('/');
      setShowMenu(false);
    } catch (error: any) {
      console.error('Logout error:', error);
      toast.error('Failed to logout');
    } finally {
      setIsLoggingOut(false);
    }
  };

  const handleProfileClick = () => {
    router.push('/profile');
    setShowMenu(false);
  };

  const getInitials = () => {
    if (user?.firstName && user?.lastName) {
      return `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`.toUpperCase();
    }
    if (user?.username) {
      return user.username.charAt(0).toUpperCase();
    }
    return 'U';
  };

  const getImageUrl = (url: string | null | undefined): string | null => {
    if (!url) return null;
    if (url.startsWith('http://') || url.startsWith('https://')) {
      return url;
    }
    if (url.startsWith('/uploads/')) {
      // Extract base URL from current location or use default
      const baseUrl = typeof window !== 'undefined' 
        ? `${window.location.protocol}//${window.location.host}`
        : '';
      return `${baseUrl}${url}`;
    }
    return url;
  };

  return (
    <div className="fixed top-4 right-4 z-50">
      <div className="relative">
        {/* Profile Button */}
        <motion.button
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          onClick={() => setShowMenu(!showMenu)}
          className={`w-12 h-12 rounded-full backdrop-blur-xl border transition-all duration-200 flex items-center justify-center shadow-lg hover:shadow-xl group ${
            isDark
              ? 'bg-white/5 border-white/10 hover:bg-white/10'
              : 'bg-gray-100/90 border-gray-300 hover:bg-gray-200'
          }`}
          title={user?.username || 'Profile'}
          aria-label="User Profile Menu"
          type="button"
        >
          {user?.profilePictureUrl || user?.profile_picture_url ? (
            <img
              src={getImageUrl(user.profilePictureUrl || user.profile_picture_url) || ''}
              alt={user?.username || 'Profile'}
              className="w-full h-full rounded-full object-cover"
            />
          ) : (
            <div className={`w-full h-full rounded-full flex items-center justify-center text-sm font-bold ${
              isDark ? 'text-white bg-gradient-to-br from-[#0EA5E9] to-[#3B82F6]' : 'text-white bg-gradient-to-br from-blue-500 to-blue-600'
            }`}>
              {getInitials()}
            </div>
          )}
        </motion.button>

        {/* Dropdown Menu */}
        <AnimatePresence>
          {showMenu && (
            <motion.div
              initial={{ opacity: 0, y: -10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.95 }}
              transition={{ duration: 0.2 }}
              className={`absolute top-14 right-0 w-56 rounded-xl backdrop-blur-xl border shadow-xl overflow-hidden ${
                isDark
                  ? 'bg-[#0B0F1C]/95 border-white/10'
                  : 'bg-white/95 border-gray-200'
              }`}
              onClick={(e) => e.stopPropagation()}
            >
              {/* User Info */}
              <div className={`px-4 py-3 border-b ${
                isDark ? 'border-white/10' : 'border-gray-200'
              }`}>
                <p className={`font-semibold text-sm ${
                  isDark ? 'text-white' : 'text-gray-900'
                }`}>
                  {user?.fullName || user?.firstName || user?.username || 'User'}
                </p>
                <p className={`text-xs mt-1 ${
                  isDark ? 'text-gray-400' : 'text-gray-600'
                }`}>
                  @{user?.username || 'user'}
                </p>
              </div>

              {/* Menu Items */}
              <div className="py-2">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handleProfileClick}
                  className={`w-full px-4 py-3 flex items-center gap-3 hover:bg-white/5 transition-colors ${
                    isDark ? 'text-white' : 'text-gray-900'
                  }`}
                >
                  <User className={`w-5 h-5 ${
                    isDark ? 'text-blue-400' : 'text-blue-600'
                  }`} />
                  <span className="font-medium">Profile</span>
                </motion.button>

                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handleLogout}
                  disabled={isLoggingOut}
                  className={`w-full px-4 py-3 flex items-center gap-3 hover:bg-red-500/10 transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                    isDark ? 'text-red-400' : 'text-red-600'
                  }`}
                >
                  <LogOut className="w-5 h-5" />
                  <span className="font-medium">
                    {isLoggingOut ? 'Logging out...' : 'Logout'}
                  </span>
                </motion.button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Overlay to close menu when clicking outside */}
      {showMenu && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => setShowMenu(false)}
        />
      )}
    </div>
  );
}

