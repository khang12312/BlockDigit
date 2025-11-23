'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { usePathname } from 'next/navigation';
import { QrCode } from 'lucide-react';
import { QRScannerModal } from './QRScannerModal';
import { UserInfoModal } from './UserInfoModal';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';

export function GlobalQRScanner() {
  const { isAuthenticated } = useAuth();
  const { theme } = useTheme();
  const pathname = usePathname();
  const router = useRouter();
  const [showScanner, setShowScanner] = useState(false);
  const [scannedUser, setScannedUser] = useState<{ userId: string | number | null; username: string | null }>({
    userId: null,
    username: null
  });
  const [showUserInfo, setShowUserInfo] = useState(false);

  // Hide on home page, auth pages, and admin pages
  const isAuthPage = pathname?.startsWith('/auth');
  const isAdminPage = pathname?.startsWith('/admin');
  if (!isAuthenticated || pathname === '/' || isAuthPage || isAdminPage) return null;

  const handleWalletScan = (address: string) => {
    toast.success('Address scanned successfully!');
    // Navigate to swap or send page with the address
    router.push(`/swap?address=${encodeURIComponent(address)}`);
  };

  const handleUserScan = (userId: string | number, username?: string) => {
    // userId could be a string (the decoded text) if parsing failed, so check if we have proper data
    const properUserId = typeof userId === 'number' || (typeof userId === 'string' && /^\d+$/.test(userId)) 
      ? (typeof userId === 'string' ? parseInt(userId, 10) : userId) 
      : null;
    setScannedUser({ userId: properUserId, username: username || (typeof userId === 'string' && !/^\d+$/.test(userId) ? userId : null) });
    setShowUserInfo(true);
  };

  const isDark = theme === 'dark';

  return (
    <>
      {/* Floating QR Scanner Button - Positioned next to theme toggle */}
      <motion.button
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        onClick={() => setShowScanner(true)}
        className={`fixed top-4 left-20 z-50 w-12 h-12 rounded-full backdrop-blur-xl border transition-all duration-200 flex items-center justify-center shadow-lg hover:shadow-xl group ${
          isDark
            ? 'bg-white/5 border-white/10 hover:bg-white/10'
            : 'bg-gray-100/90 border-gray-300 hover:bg-gray-200'
        }`}
        title="Scan QR Code"
        aria-label="Scan QR Code"
        type="button"
      >
        <div className="relative">
          <QrCode className={`w-5 h-5 transition-colors ${
            isDark ? 'text-blue-400 group-hover:text-blue-300' : 'text-blue-600 group-hover:text-blue-700'
          }`} strokeWidth={2} />
        </div>
        {/* Glow effect */}
        <motion.div
          className={`absolute inset-0 rounded-full pointer-events-none ${
            isDark ? 'bg-blue-400/20' : 'bg-blue-600/20'
          }`}
          animate={{
            opacity: [0, 0.5, 0],
            scale: [0.8, 1.2, 0.8]
          }}
          transition={{
            duration: 2,
            repeat: Infinity,
            ease: 'easeInOut'
          }}
        />
      </motion.button>

      {/* QR Scanner Modal */}
      <QRScannerModal
        isOpen={showScanner}
        onClose={() => setShowScanner(false)}
        onScan={handleWalletScan}
        onUserScan={handleUserScan}
      />

      {/* User Info Modal */}
      <UserInfoModal
        isOpen={showUserInfo}
        onClose={() => {
          setShowUserInfo(false);
          setScannedUser({ userId: null, username: null });
        }}
        userId={scannedUser.userId}
        username={scannedUser.username}
      />
    </>
  );
}

