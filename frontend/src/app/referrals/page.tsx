'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { ReferralLinkShare } from '@/components/referral/ReferralLinkShare';
import { useAuth } from '@/contexts/AuthContext';
import axios from 'axios';
import { 
  Users, 
  DollarSign, 
  TrendingUp, 
  Award,
  Star,
  Loader
} from 'lucide-react';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';

export default function ReferralsPage() {
  const [activeTab, setActiveTab] = useState('overview');
  const [referralStats, setReferralStats] = useState<any>(null);
  const [directReferrals, setDirectReferrals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  // Fetch referral data - optimized
  useEffect(() => {
    const fetchReferralData = async () => {
      if (!user?._id) {
        setLoading(false);
        return;
      }
      
      try {
        // Get token from cookies
        const token = document.cookie
          .split('; ')
          .find(row => row.startsWith('accessToken='))
          ?.split('=')[1];
        
        if (!token) {
          setLoading(false);
          return;
        }
        
        const response = await axios.get(`${API_URL}/referral/stats/${user._id}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        
        setReferralStats(response.data.data);
        setDirectReferrals(response.data.data.directReferrals || []);
      } catch (error) {
        console.error('Failed to fetch referral data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchReferralData();
  }, [user?._id]);

  // Calculate totals from real data
  const totalReferralsCount = user ? 
    (user.totalReferrals?.level1 || 0) + 
    (user.totalReferrals?.level2 || 0) + 
    (user.totalReferrals?.level3 || 0) : 0;

  const totalEarnings = user ? 
    (user.levelCompletions?.level1?.rewardDistributed || 0) +
    (user.levelCompletions?.level2?.rewardDistributed || 0) +
    (user.levelCompletions?.level3?.rewardDistributed || 0) : 0;

  return (
    <DashboardLayout>
      <div className="p-4 md:p-8">
        <div className="max-w-7xl mx-auto space-y-8">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col md:flex-row md:items-center md:justify-between"
          >
            <div>
              <h1 className="text-3xl font-bold text-white mb-2">Referral Program</h1>
              <p className="text-gray-400">Earn rewards through our 3-level referral system</p>
            </div>
          </motion.div>

          {/* Referral Link Share Component */}
          <ReferralLinkShare />

        {/* Referral Stats Overview */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="card p-6 animate-pulse">
                <div className="flex items-center justify-between mb-4">
                  <div className="h-4 bg-white/5 rounded w-24"></div>
                  <div className="w-5 h-5 bg-white/5 rounded"></div>
                </div>
                <div className="space-y-2">
                  <div className="h-8 bg-white/5 rounded w-16"></div>
                  <div className="h-3 bg-white/5 rounded w-32"></div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"
          >
            <motion.div
              whileHover={{ scale: 1.05 }}
              className="card p-6 border-[#0EA5E9]/30"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-medium text-gray-400">Total Referrals</h3>
                <Users className="w-5 h-5 text-[#0EA5E9]" />
              </div>
              <div className="space-y-2">
                <p className="text-2xl font-bold text-white">{totalReferralsCount}</p>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-gray-500">L1: {user?.totalReferrals?.level1 || 0}</span>
                  <span className="text-gray-500">L2: {user?.totalReferrals?.level2 || 0}</span>
                  <span className="text-gray-500">L3: {user?.totalReferrals?.level3 || 0}</span>
                </div>
              </div>
            </motion.div>

            <motion.div
              whileHover={{ scale: 1.05 }}
              className="card p-6 border-green-500/30"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-medium text-gray-400">Direct Referrals</h3>
                <Star className="w-5 h-5 text-green-400" />
              </div>
              <div className="space-y-2">
                <p className="text-2xl font-bold text-white">{directReferrals.length}</p>
                <p className="text-sm text-gray-400">
                  Level 1 members
                </p>
              </div>
            </motion.div>

            <motion.div
              whileHover={{ scale: 1.05 }}
              className="card p-6 border-yellow-500/30"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-medium text-gray-400">Total Earnings</h3>
                <DollarSign className="w-5 h-5 text-yellow-400" />
              </div>
              <div className="space-y-2">
                <p className="text-2xl font-bold text-white">${totalEarnings.toFixed(2)}</p>
                <p className="text-sm text-yellow-400">All time</p>
              </div>
            </motion.div>

            <motion.div
              whileHover={{ scale: 1.05 }}
              className="card p-6 border-green-500/30"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-medium text-gray-400">Referral Level</h3>
                <Award className="w-5 h-5 text-green-400" />
              </div>
              <div className="space-y-2">
                <p className="text-2xl font-bold text-white">Level {user?.referralLevel || 1}</p>
                <p className="text-sm text-green-400">Current tier</p>
              </div>
            </motion.div>
          </motion.div>
        )}

        {/* Recent Referrals */}
        {!loading && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="card p-6"
          >
            <h2 className="text-xl font-semibold text-white mb-6">Direct Referrals</h2>
            
            {directReferrals.length === 0 ? (
              <div className="text-center py-12">
                <Users className="w-16 h-16 text-gray-600 mx-auto mb-4" />
                <p className="text-white text-lg mb-1">No referrals yet</p>
                <p className="text-sm text-gray-400">Share your referral link to start earning</p>
              </div>
            ) : (
              <div className="space-y-3">
                {directReferrals.map((referral, index) => (
                  <motion.div
                    key={referral._id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.5 + index * 0.1 }}
                    whileHover={{ scale: 1.02 }}
                    className="card p-4 flex items-center justify-between hover:bg-white/8 transition-colors"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-[#0EA5E9]/20 rounded-full flex items-center justify-center">
                        <Users className="w-6 h-6 text-[#0EA5E9]" />
                      </div>
                      <div>
                        <p className="text-white font-medium">@{referral.username}</p>
                        <p className="text-sm text-gray-400">
                          {referral.firstName} {referral.lastName}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-6">
                      <div className="text-right">
                        <p className="text-sm text-gray-400">
                          Joined {new Date(referral.createdAt).toLocaleDateString()}
                        </p>
                        <p className="text-xs text-gray-500">
                          {referral.totalReferrals?.level1 || 0} referrals
                        </p>
                      </div>
                      <div className="px-3 py-1 rounded-lg text-xs font-medium bg-green-500/20 text-green-400 border border-green-500/30">
                        Active
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </motion.div>
        )}
        </div>
      </div>
    </DashboardLayout>
  );
}
