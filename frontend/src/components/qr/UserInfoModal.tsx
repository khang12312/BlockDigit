'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, User, Send, Download, CheckCircle2, Mail, Shield, Calendar } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { APP_CONFIG } from '@/config/env';
import axios from 'axios';
import toast from 'react-hot-toast';

interface UserInfo {
  id: string | number;
  username: string;
  firstName: string;
  lastName: string;
  fullName: string;
  profilePictureUrl?: string | null;
  referralCode?: string;
  kycStatus: string;
  kycLevel: number;
  isActive: boolean;
  isVerified: boolean;
  createdAt: string;
}

interface UserInfoModalProps {
  isOpen: boolean;
  onClose: () => void;
  userId: string | number | null;
  username?: string | null;
}

export function UserInfoModal({ isOpen, onClose, userId, username }: UserInfoModalProps) {
  const router = useRouter();
  const [user, setUser] = useState<UserInfo | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen && (userId || username)) {
      fetchUserInfo();
    } else {
      setUser(null);
    }
  }, [isOpen, userId, username]);

  const fetchUserInfo = async () => {
    try {
      setLoading(true);
      const identifier = userId || username;
      const response = await axios.get(`${APP_CONFIG.apiBaseUrl}/users/by/${identifier}`);
      
      if (response.data.success) {
        setUser(response.data.data.user);
      } else {
        toast.error('User not found');
        onClose();
      }
    } catch (error: any) {
      console.error('Failed to fetch user:', error);
      toast.error(error.response?.data?.message || 'Failed to fetch user information');
      onClose();
    } finally {
      setLoading(false);
    }
  };

  const handleSend = () => {
    if (!user) return;
    // Navigate to send page with user address or identifier
    router.push(`/wallet/send?user=${user.username || user.id}`);
    onClose();
  };

  const handleReceive = () => {
    if (!user) return;
    // Navigate to receive page or show user's receive address
    router.push(`/wallet/receive?from=${user.username || user.id}`);
    onClose();
  };

  const getInitials = () => {
    if (!user) return 'U';
    const first = user.firstName?.charAt(0) || '';
    const last = user.lastName?.charAt(0) || '';
    return (first + last).toUpperCase() || user.username?.charAt(0).toUpperCase() || 'U';
  };

  const getImageUrl = (url: string | null | undefined): string | null => {
    if (!url) return null;
    if (url.startsWith('http://') || url.startsWith('https://')) {
      return url;
    }
    if (url.startsWith('/uploads/')) {
      const apiBaseUrl = APP_CONFIG.apiBaseUrl;
      const baseUrl = apiBaseUrl.replace('/api/v1', '');
      return `${baseUrl}${url}`;
    }
    return url;
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
          onClick={(e) => e.stopPropagation()}
          className="relative w-full max-w-md mx-4 bg-[#0B0F1C] rounded-2xl border border-white/10 shadow-2xl overflow-hidden"
        >
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-white/10">
            <h2 className="text-xl font-semibold text-white">User Information</h2>
            <button
              onClick={onClose}
              className="p-2 rounded-xl hover:bg-white/10 transition-colors"
            >
              <X className="w-5 h-5 text-white" />
            </button>
          </div>

          {/* Content */}
          <div className="p-6">
            {loading ? (
              <div className="text-center py-12">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#0EA5E9] mx-auto"></div>
                <p className="text-gray-400 mt-4">Loading user information...</p>
              </div>
            ) : user ? (
              <>
                {/* Profile Picture */}
                <div className="flex flex-col items-center mb-6">
                  <div className="relative">
                    <div className="w-24 h-24 rounded-full overflow-hidden border-4 border-[#0EA5E9]/30 bg-gradient-to-br from-[#0EA5E9] to-[#3B82F6] flex items-center justify-center">
                      {getImageUrl(user.profilePictureUrl) ? (
                        <img 
                          src={getImageUrl(user.profilePictureUrl)!} 
                          alt={user.fullName} 
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-white text-3xl font-bold">{getInitials()}</span>
                      )}
                    </div>
                    {user.isVerified && (
                      <div className="absolute bottom-0 right-0 w-6 h-6 bg-green-500 rounded-full flex items-center justify-center border-2 border-[#0B0F1C]">
                        <CheckCircle2 className="w-4 h-4 text-white" />
                      </div>
                    )}
                  </div>
                  <h3 className="text-xl font-bold text-white mt-4">{user.fullName || user.username}</h3>
                  <p className="text-gray-400 text-sm">@{user.username}</p>
                </div>

                {/* User Info */}
                <div className="space-y-3 mb-6">
                  {user.referralCode && (
                    <div className="flex items-center gap-3 p-3 bg-white/5 rounded-xl">
                      <User className="w-5 h-5 text-[#0EA5E9]" />
                      <div>
                        <p className="text-xs text-gray-400">Referral Code</p>
                        <p className="text-white font-medium">{user.referralCode}</p>
                      </div>
                    </div>
                  )}

                  <div className="flex items-center gap-3 p-3 bg-white/5 rounded-xl">
                    <Shield className="w-5 h-5 text-[#0EA5E9]" />
                    <div>
                      <p className="text-xs text-gray-400">KYC Status</p>
                      <p className="text-white font-medium capitalize">{user.kycStatus || 'Not Verified'}</p>
                    </div>
                  </div>

                  {user.createdAt && (
                    <div className="flex items-center gap-3 p-3 bg-white/5 rounded-xl">
                      <Calendar className="w-5 h-5 text-[#0EA5E9]" />
                      <div>
                        <p className="text-xs text-gray-400">Member Since</p>
                        <p className="text-white font-medium">
                          {new Date(user.createdAt).toLocaleDateString('en-US', { 
                            year: 'numeric', 
                            month: 'long' 
                          })}
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="grid grid-cols-2 gap-3">
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={handleSend}
                    className="flex items-center justify-center gap-2 px-4 py-3 bg-gradient-to-r from-[#0EA5E9] to-[#3B82F6] text-white rounded-xl font-medium hover:shadow-lg hover:shadow-[#0EA5E9]/30 transition-all"
                  >
                    <Send className="w-5 h-5" />
                    Send
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={handleReceive}
                    className="flex items-center justify-center gap-2 px-4 py-3 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-xl font-medium hover:shadow-lg hover:shadow-green-500/30 transition-all"
                  >
                    <Download className="w-5 h-5" />
                    Request
                  </motion.button>
                </div>
              </>
            ) : (
              <div className="text-center py-12">
                <p className="text-gray-400">No user information available</p>
              </div>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

