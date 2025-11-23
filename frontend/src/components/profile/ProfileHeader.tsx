'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { RefreshCw, Edit2, User as UserIcon, Mail, Calendar } from 'lucide-react';
import toast from 'react-hot-toast';

interface User {
  _id: string;
  firstName: string;
  lastName: string;
  username: string;
  email: string;
  kycStatus: string;
  miningStatus: string;
  isVerified: boolean;
  availableBalance: number;
  totalEarnings: number;
  totalReferrals: {
    level1: number;
    level2: number;
    level3: number;
  };
  hashRate: number;
  createdAt: string;
  [key: string]: any;
}

interface ProfileHeaderProps {
  user: User;
  onRefresh: () => void;
  isLoadingBalance?: boolean;
}

export default function ProfileHeader({ user, onRefresh, isLoadingBalance = false }: ProfileHeaderProps) {
  const [isRefreshing, setIsRefreshing] = useState(false);

  const getInitials = (firstName: string, lastName: string) => {
    return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'approved': return 'bg-green-500/20 text-green-500 dark:text-green-400 border-green-500/30';
      case 'pending': return 'bg-yellow-500/20 text-yellow-500 dark:text-yellow-400 border-yellow-500/30';
      case 'submitted': return 'bg-[#0EA5E9]/20 text-[#0EA5E9] border-[#0EA5E9]/30';
      case 'rejected': return 'bg-red-500/20 text-red-500 dark:text-red-400 border-red-500/30';
      default: return 'bg-gray-500/20 text-gray-500 dark:text-gray-400 border-gray-500/30';
    }
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await onRefresh();
      toast.success('Profile refreshed');
    } catch (error) {
      toast.error('Failed to refresh profile');
    } finally {
      setIsRefreshing(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      className="card p-6 md:p-8"
    >
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        {/* User Info */}
        <div className="flex items-center space-x-4 flex-1">
          {/* Avatar */}
          <div className="relative">
            <div className="w-20 h-20 md:w-24 md:h-24 bg-gradient-to-br from-[#0EA5E9] to-[#3B82F6] rounded-2xl flex items-center justify-center text-white text-2xl md:text-3xl font-bold shadow-lg shadow-[#0EA5E9]/30">
              {getInitials(user.firstName, user.lastName)}
            </div>
            {user.isVerified && (
              <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-green-500 rounded-full border-2 border-white dark:border-[#0B0F1C] flex items-center justify-center">
                <span className="text-white text-xs">✓</span>
            </div>
            )}
          </div>

          {/* User Details */}
          <div className="flex-1">
            <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white mb-2">
              {user.firstName} {user.lastName}
            </h1>
            <div className="flex flex-wrap items-center gap-3 text-sm text-gray-600 dark:text-gray-400 mb-3">
              <div className="flex items-center gap-1">
                <UserIcon className="w-4 h-4" />
                <span>@{user.username}</span>
              </div>
              <div className="flex items-center gap-1">
                <Mail className="w-4 h-4" />
                <span>{user.email}</span>
              </div>
              <div className="flex items-center gap-1">
                <Calendar className="w-4 h-4" />
                <span>Joined {new Date(user.createdAt).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}</span>
              </div>
            </div>
            
            {/* Status Badge */}
            <div className="inline-flex items-center gap-2">
              <span className={`px-3 py-1 rounded-lg text-xs font-medium border ${getStatusColor(user.kycStatus)}`}>
                KYC: {user.kycStatus.charAt(0).toUpperCase() + user.kycStatus.slice(1)}
              </span>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={handleRefresh}
            disabled={isRefreshing || isLoadingBalance}
            className="p-3 rounded-xl bg-gray-100 dark:bg-white/5 hover:bg-gray-200 dark:hover:bg-white/10 border border-gray-200 dark:border-white/10 transition-colors disabled:opacity-50"
            title="Refresh Profile"
          >
            <RefreshCw className={`w-5 h-5 text-gray-600 dark:text-gray-400 ${isRefreshing ? 'animate-spin' : ''}`} />
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="px-4 py-3 bg-gradient-to-r from-[#0EA5E9] to-[#3B82F6] text-white rounded-xl hover:shadow-lg hover:shadow-[#0EA5E9]/30 transition-all font-medium text-sm flex items-center gap-2"
          >
            <Edit2 className="w-4 h-4" />
            Edit Profile
          </motion.button>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-8 pt-8 border-t border-gray-200 dark:border-white/10">
        <motion.div
          whileHover={{ scale: 1.05 }}
          className="text-center p-4 rounded-xl bg-gray-50 dark:bg-white/5 hover:bg-gray-100 dark:hover:bg-white/10 transition-colors"
        >
          <div className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white mb-1">
            ${((user.availableBalance || 0) as number).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="text-xs text-gray-600 dark:text-gray-400">Available Balance</div>
        </motion.div>
        <motion.div
          whileHover={{ scale: 1.05 }}
          className="text-center p-4 rounded-xl bg-gray-50 dark:bg-white/5 hover:bg-gray-100 dark:hover:bg-white/10 transition-colors"
        >
          <div className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white mb-1">
            ${((user.totalEarnings || 0) as number).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="text-xs text-gray-600 dark:text-gray-400">Total Earnings</div>
        </motion.div>
        <motion.div
          whileHover={{ scale: 1.05 }}
          className="text-center p-4 rounded-xl bg-gray-50 dark:bg-white/5 hover:bg-gray-100 dark:hover:bg-white/10 transition-colors"
        >
          <div className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white mb-1">
            {(user.totalReferrals?.level1 || 0) + (user.totalReferrals?.level2 || 0) + (user.totalReferrals?.level3 || 0)}
          </div>
          <div className="text-xs text-gray-600 dark:text-gray-400">Total Referrals</div>
        </motion.div>
        <motion.div
          whileHover={{ scale: 1.05 }}
          className="text-center p-4 rounded-xl bg-gray-50 dark:bg-white/5 hover:bg-gray-100 dark:hover:bg-white/10 transition-colors"
        >
          <div className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white mb-1">{(user.hashRate || 0)}x</div>
          <div className="text-xs text-gray-600 dark:text-gray-400">Hash Rate</div>
        </motion.div>
      </div>
    </motion.div>
  );
}
