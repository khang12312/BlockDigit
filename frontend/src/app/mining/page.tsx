'use client';

import { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { motion } from 'framer-motion';
import { miningService } from '@/lib/api/mining';
import { useAuth } from '@/contexts/AuthContext';
import toast from 'react-hot-toast';
import Link from 'next/link';
import { 
  Zap, 
  TrendingUp, 
  Activity, 
  DollarSign,
  RefreshCw,
  Package,
  Users,
  Clock,
  CheckCircle,
  AlertCircle,
  Play,
  Pause,
  Timer,
  Percent,
  Target,
  Award
} from 'lucide-react';
import { DigitHashMiner } from '@/components/mining/DigitHashMiner';

interface MiningPackage {
  id: string | number;
  package_id?: number;
  package?: {
    id: number;
    name: string;
    price: number;
    reward_amount: number;
    duration_days: number;
    package_type?: string;
  };
  status: string;
  progress: number;
  mining_speed: number;
  direct_referrals: number;
  reward_started: boolean;
  total_reward_usdtz: number;
  earned_usdtz: number;
  started_at: string;
  completed_at?: string;
}

interface MiningStatus {
  status: string;
  hashRate: number;
  totalEarnings: number;
  activePackages: number;
  packages: MiningPackage[];
}

export default function MiningPage() {
  const { user } = useAuth();
  const [miningStatus, setMiningStatus] = useState<MiningStatus | null>(null);
  const [packages, setPackages] = useState<MiningPackage[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [referralCount, setReferralCount] = useState(0);
  const [miningSpeed, setMiningSpeed] = useState(1);

  const getSpeedMultiplier = (referrals: number) => {
    if (referrals >= 6) return 10.0;
    if (referrals === 5) return 5.0;
    if (referrals === 4) return 4.0;
    if (referrals === 3) return 3.0;
    if (referrals === 2) return 2.0;
    if (referrals === 1) return 1.5;
    return 1.0;
  };

  const getSpeedColor = (speed: number) => {
    if (speed >= 10) return 'text-green-400';
    if (speed >= 5) return 'text-yellow-400';
    if (speed >= 3) return 'text-orange-400';
    return 'text-blue-400';
  };

  const getSpeedLabel = (speed: number) => {
    if (speed >= 10) return 'Maximum Speed';
    if (speed >= 5) return 'High Speed';
    if (speed >= 3) return 'Fast Speed';
    if (speed >= 2) return 'Normal Speed';
    return 'Base Speed';
  };

  const fetchMiningData = async () => {
    try {
      const [statusRes, packagesRes] = await Promise.all([
        miningService.getStatus(),
        miningService.getMyPackages()
      ]);

      const statusData = statusRes.data?.data || statusRes.data;
      const packagesData = packagesRes.data?.data || packagesRes.data || [];

      setMiningStatus(statusData);
      setPackages(Array.isArray(packagesData) ? packagesData : []);
    } catch (error: any) {
      console.error('Failed to fetch mining data:', error);
      toast.error(error.response?.data?.message || 'Failed to load mining data');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (user) {
      const directRefs = user?.totalReferrals?.level1 || 0;
      setReferralCount(directRefs);
      setMiningSpeed(getSpeedMultiplier(directRefs));
    }
  }, [user]);

  useEffect(() => {
    fetchMiningData();
  }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchMiningData();
  };

  const handlePauseResume = async (pkgId: string | number, currentStatus: string) => {
    try {
      if (currentStatus === 'active' || currentStatus === 'paused') {
        const action = currentStatus === 'active' ? 'pause' : 'resume';
        if (action === 'pause') {
          await miningService.pauseMining(pkgId.toString());
          toast.success('Mining paused successfully');
        } else {
          await miningService.resumeMining(pkgId.toString());
          toast.success('Mining resumed successfully');
        }
        fetchMiningData();
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to update mining status');
    }
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return 'N/A';
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-US', { 
        year: 'numeric', 
        month: 'short', 
        day: 'numeric' 
      });
    } catch {
      return 'N/A';
    }
  };

  const calculateDaysElapsed = (startDate: string) => {
    if (!startDate) return 0;
    try {
      const start = new Date(startDate);
      const now = new Date();
      const diff = now.getTime() - start.getTime();
      return Math.floor(diff / (1000 * 60 * 60 * 24));
    } catch {
      return 0;
    }
  };

  const miningActive = miningStatus?.status === 'active' || packages.some(p => p.status === 'active');
  const baseHashRate = miningStatus?.hashRate || 1.0;
  const hashRate = baseHashRate * miningSpeed;
  const earnings = miningStatus?.totalEarnings || packages.reduce((sum, p) => sum + parseFloat(p.earned_usdtz?.toString() || '0'), 0);
  const activePackagesCount = miningStatus?.activePackages || packages.filter(p => p.status === 'active').length;

  if (loading) {
    return (
      <DashboardLayout>
        <div className="min-h-screen flex items-center justify-center">
          <RefreshCw className="w-12 h-12 text-[#0EA5E9] animate-spin" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="min-h-screen bg-[#0d111c] p-4 md:p-6 lg:p-8">
        <div className="max-w-7xl mx-auto space-y-6">
          {/* Digit Hash Interface */}
          <div className="flex justify-center mb-8">
            <DigitHashMiner 
              onBoostClick={() => {
                if (referralCount < 6) {
                  window.location.href = '/referrals';
                } else {
                  toast.success('You already have maximum mining speed!');
                }
              }}
            />
          </div>
          
          {/* Original Dashboard Content */}
          <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-white mb-2">Mining Dashboard</h1>
              <p className="text-gray-600 dark:text-gray-400">Monitor and manage your mining operations</p>
            </div>
              <motion.button 
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={handleRefresh}
                disabled={refreshing}
              className="px-4 py-2 bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl text-gray-700 dark:text-white hover:bg-gray-100 dark:hover:bg-white/10 transition-all flex items-center gap-2 disabled:opacity-50"
              >
                <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
              </motion.button>
            </div>

        {/* Stats Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
          {/* Hash Rate */}
            <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
              className="card p-6 relative overflow-hidden group"
            >
              <div className="absolute inset-0 bg-gradient-to-br from-[#0EA5E9]/10 to-purple-500/10 opacity-0 group-hover:opacity-100 transition-opacity"></div>
              <div className="relative">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-sm font-medium text-gray-600 dark:text-gray-400">Hash Rate</span>
                  <div className={`w-10 h-10 rounded-xl bg-gradient-to-br from-[#0EA5E9] to-blue-600 flex items-center justify-center ${getSpeedColor(miningSpeed).replace('text-', 'bg-')}/10`}>
                    <Zap className={`w-5 h-5 ${getSpeedColor(miningSpeed)}`} />
                  </div>
                </div>
                <div className="text-3xl font-bold text-gray-900 dark:text-white mb-1">
                  {hashRate.toFixed(2)} <span className="text-lg text-gray-500 dark:text-gray-400">TH/s</span>
                </div>
                <div className="flex items-center gap-2 mt-2">
                  <span className={`text-xs font-medium ${getSpeedColor(miningSpeed)}`}>
                        {miningSpeed.toFixed(1)}x Speed
                  </span>
                  <span className="text-xs text-gray-500 dark:text-gray-400">
                    • {getSpeedLabel(miningSpeed)}
                  </span>
                </div>
              </div>
            </motion.div>

            {/* Total Earnings */}
            <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
              className="card p-6 relative overflow-hidden group"
            >
              <div className="absolute inset-0 bg-gradient-to-br from-green-500/10 to-emerald-500/10 opacity-0 group-hover:opacity-100 transition-opacity"></div>
              <div className="relative">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Earnings</span>
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-green-500 to-emerald-600 flex items-center justify-center bg-green-500/10">
                    <DollarSign className="w-5 h-5 text-green-500 dark:text-green-400" />
                  </div>
                </div>
                <div className="text-3xl font-bold text-gray-900 dark:text-white mb-1">
                  ${earnings.toFixed(4)} <span className="text-lg text-gray-500 dark:text-gray-400">USDT</span>
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                  From all packages
                </div>
              </div>
            </motion.div>

            {/* Active Packages */}
            <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
              className="card p-6 relative overflow-hidden group"
            >
              <div className="absolute inset-0 bg-gradient-to-br from-purple-500/10 to-pink-500/10 opacity-0 group-hover:opacity-100 transition-opacity"></div>
              <div className="relative">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-sm font-medium text-gray-600 dark:text-gray-400">Active Packages</span>
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-pink-600 flex items-center justify-center bg-purple-500/10">
                    <Package className="w-5 h-5 text-purple-500 dark:text-purple-400" />
                  </div>
                </div>
                <div className="text-3xl font-bold text-gray-900 dark:text-white mb-1">
                  {activePackagesCount}
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                  {activePackagesCount === 1 ? 'Package running' : 'Packages running'}
                </div>
              </div>
            </motion.div>

          {/* Status */}
            <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
              className="card p-6 relative overflow-hidden group"
          >
              <div className={`absolute inset-0 ${miningActive ? 'bg-gradient-to-br from-green-500/10 to-emerald-500/10' : 'bg-gradient-to-br from-gray-500/10 to-gray-600/10'} opacity-0 group-hover:opacity-100 transition-opacity`}></div>
              <div className="relative">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-sm font-medium text-gray-600 dark:text-gray-400">Status</span>
                  <div className={`w-10 h-10 rounded-xl ${miningActive ? 'bg-gradient-to-br from-green-500 to-emerald-600 bg-green-500/10' : 'bg-gradient-to-br from-gray-500 to-gray-600 bg-gray-500/10'} flex items-center justify-center`}>
                    <Activity className={`w-5 h-5 ${miningActive ? 'text-green-500 dark:text-green-400' : 'text-gray-400'}`} />
                  </div>
                </div>
                <div className={`text-3xl font-bold mb-2 ${miningActive ? 'text-green-500 dark:text-green-400' : 'text-gray-400'}`}>
              {miningActive ? 'Active' : 'Inactive'}
                </div>
            {!miningActive && (
              <Link 
                href="/packages"
                    className="text-sm text-[#0EA5E9] hover:text-blue-600 dark:hover:text-blue-400 transition-colors inline-flex items-center gap-1"
              >
                Purchase Package →
              </Link>
                    )}
              </div>
            </motion.div>
          </div>

          {/* Referral Boost Section */}
          {referralCount < 6 && (
            <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
              className="card p-6 bg-gradient-to-r from-yellow-500/10 via-orange-500/10 to-yellow-500/10 border-yellow-500/20"
            >
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-yellow-500 to-orange-500 flex items-center justify-center flex-shrink-0">
                  <TrendingUp className="w-6 h-6 text-white" />
                </div>
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">Boost Your Mining Speed</h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                    Invite {6 - referralCount} more {referralCount === 5 ? 'person' : 'people'} to unlock maximum mining speed (10x)
                  </p>
                  <div className="flex items-center gap-4">
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-medium text-gray-600 dark:text-gray-400">Referral Progress</span>
                        <span className="text-xs font-medium text-gray-900 dark:text-white">{referralCount} / 6</span>
                      </div>
                      <div className="w-full bg-gray-200 dark:bg-white/10 rounded-full h-2.5">
                        <motion.div 
                          initial={{ width: 0 }}
                          animate={{ width: `${Math.min((referralCount / 6) * 100, 100)}%` }}
                          className="bg-gradient-to-r from-yellow-500 to-orange-500 h-2.5 rounded-full"
                        />
                            </div>
          </div>
                    <Link href="/referrals">
                      <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        className="px-4 py-2 bg-gradient-to-r from-yellow-500 to-orange-500 text-white rounded-lg text-sm font-medium hover:from-yellow-600 hover:to-orange-600 transition-all"
                      >
                        Invite Friends
                      </motion.button>
                    </Link>
                  </div>
                </div>
            </div>
          </motion.div>
        )}

          {/* Active Packages Section */}
          {packages.length > 0 ? (
            <div className="space-y-4">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Active Mining Packages</h2>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6">
                {packages.map((pkg, index) => {
                  const packageInfo = pkg.package || pkg.package_id;
                  const packageName = typeof packageInfo === 'object' ? packageInfo?.name : `Package #${pkg.id}`;
                  const packagePrice = typeof packageInfo === 'object' ? packageInfo?.price : 0;
                  const totalReward = parseFloat(pkg.total_reward_usdtz?.toString() || '0');
                  const earned = parseFloat(pkg.earned_usdtz?.toString() || '0');
                  const progress = parseFloat(pkg.progress?.toString() || '0');
                  const daysElapsed = calculateDaysElapsed(pkg.started_at);
                  const isActive = pkg.status === 'active';
                  const isCompleted = pkg.status === 'completed';
                  const isPaused = pkg.status === 'paused';

                  return (
                    <motion.div
                      key={pkg.id || index}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.1 }}
                      className="card p-6 relative overflow-hidden group"
                    >
                      {/* Status Badge */}
                      <div className="absolute top-4 right-4">
                        {isActive && (
                          <span className="px-3 py-1 bg-green-500/20 text-green-500 dark:text-green-400 text-xs font-medium rounded-full border border-green-500/30">
                            Active
                          </span>
                        )}
                        {isPaused && (
                          <span className="px-3 py-1 bg-yellow-500/20 text-yellow-500 dark:text-yellow-400 text-xs font-medium rounded-full border border-yellow-500/30">
                            Paused
                          </span>
                        )}
                        {isCompleted && (
                          <span className="px-3 py-1 bg-blue-500/20 text-blue-500 dark:text-blue-400 text-xs font-medium rounded-full border border-blue-500/30">
                            Completed
                          </span>
                        )}
                      </div>

                      {/* Package Header */}
                      <div className="mb-6">
                        <div className="flex items-center gap-3 mb-2">
                          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#0EA5E9] to-purple-500 flex items-center justify-center">
                            <Package className="w-6 h-6 text-white" />
                          </div>
                          <div className="flex-1">
                            <h3 className="text-xl font-bold text-gray-900 dark:text-white">{packageName}</h3>
                            <p className="text-sm text-gray-500 dark:text-gray-400">Investment: ${packagePrice.toLocaleString()}</p>
                          </div>
                        </div>
                      </div>

                      {/* Progress Bar */}
                      <div className="mb-6">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm font-medium text-gray-600 dark:text-gray-400">Progress</span>
                          <span className="text-sm font-bold text-gray-900 dark:text-white">{progress.toFixed(2)}%</span>
                        </div>
                        <div className="w-full bg-gray-200 dark:bg-white/10 rounded-full h-3 overflow-hidden">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${progress}%` }}
                            transition={{ duration: 0.5 }}
                            className={`h-3 rounded-full ${
                              isCompleted 
                                ? 'bg-gradient-to-r from-blue-500 to-blue-600' 
                                : isActive
                                ? 'bg-gradient-to-r from-[#0EA5E9] to-purple-500'
                                : 'bg-gradient-to-r from-gray-400 to-gray-500'
                            }`}
                          />
                        </div>
                      </div>

                      {/* Stats Grid */}
                      <div className="grid grid-cols-2 gap-4 mb-6">
                        <div className="p-4 bg-gray-50 dark:bg-white/5 rounded-xl">
                          <div className="flex items-center gap-2 mb-1">
                            <DollarSign className="w-4 h-4 text-green-500 dark:text-green-400" />
                            <span className="text-xs text-gray-500 dark:text-gray-400">Earned</span>
                          </div>
                          <div className="text-lg font-bold text-gray-900 dark:text-white">
                            ${earned.toFixed(4)}
                          </div>
                        </div>
                        <div className="p-4 bg-gray-50 dark:bg-white/5 rounded-xl">
                          <div className="flex items-center gap-2 mb-1">
                            <Target className="w-4 h-4 text-[#0EA5E9]" />
                            <span className="text-xs text-gray-500 dark:text-gray-400">Total Reward</span>
                          </div>
                          <div className="text-lg font-bold text-gray-900 dark:text-white">
                            ${totalReward.toFixed(4)}
                          </div>
                        </div>
                        <div className="p-4 bg-gray-50 dark:bg-white/5 rounded-xl">
                          <div className="flex items-center gap-2 mb-1">
                            <Zap className={`w-4 h-4 ${getSpeedColor(pkg.mining_speed || 1)}`} />
                            <span className="text-xs text-gray-500 dark:text-gray-400">Mining Speed</span>
                          </div>
                          <div className={`text-lg font-bold ${getSpeedColor(pkg.mining_speed || 1)}`}>
                            {(pkg.mining_speed || 1).toFixed(1)}x
                          </div>
                        </div>
                        <div className="p-4 bg-gray-50 dark:bg-white/5 rounded-xl">
                          <div className="flex items-center gap-2 mb-1">
                            <Clock className="w-4 h-4 text-purple-500" />
                            <span className="text-xs text-gray-500 dark:text-gray-400">Days Active</span>
                          </div>
                          <div className="text-lg font-bold text-gray-900 dark:text-white">
                            {daysElapsed}
                          </div>
                        </div>
                      </div>

                      {/* Referral Status */}
                      {!pkg.reward_started && (
                        <div className="mb-4 p-3 bg-yellow-500/10 border border-yellow-500/20 rounded-xl">
                          <div className="flex items-center gap-2 mb-1">
                            <AlertCircle className="w-4 h-4 text-yellow-500" />
                            <span className="text-xs font-medium text-yellow-600 dark:text-yellow-400">
                              Need {6 - (pkg.direct_referrals || 0)} more referrals to start rewards
                            </span>
                          </div>
                        </div>
                      )}

                      {/* Actions */}
                      {(isActive || isPaused) && (
                        <div className="flex items-center gap-2">
                          <motion.button
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={() => handlePauseResume(pkg.id, pkg.status)}
                            className={`flex-1 px-4 py-2 rounded-lg font-medium transition-all ${
                              isActive
                                ? 'bg-yellow-500/10 text-yellow-600 dark:text-yellow-400 border border-yellow-500/20 hover:bg-yellow-500/20'
                                : 'bg-green-500/10 text-green-600 dark:text-green-400 border border-green-500/20 hover:bg-green-500/20'
                            }`}
                          >
                            <div className="flex items-center justify-center gap-2">
                              {isActive ? (
                                <>
                                  <Pause className="w-4 h-4" />
                                  <span>Pause Mining</span>
                                </>
                              ) : (
                                <>
                                  <Play className="w-4 h-4" />
                                  <span>Resume Mining</span>
                                </>
                              )}
                            </div>
                          </motion.button>
                        </div>
                      )}

                      {/* Start Date */}
                      <div className="mt-4 pt-4 border-t border-gray-200 dark:border-white/10">
                        <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                          <span>Started: {formatDate(pkg.started_at)}</span>
                          {pkg.completed_at && (
                            <span>Completed: {formatDate(pkg.completed_at)}</span>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          ) : (
            /* Empty State */
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
              className="card p-12 text-center"
            >
              <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-gradient-to-br from-[#0EA5E9]/20 to-purple-500/20 flex items-center justify-center">
                <Package className="w-10 h-10 text-[#0EA5E9]" />
              </div>
              <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">No Active Mining Packages</h3>
              <p className="text-gray-600 dark:text-gray-400 mb-8 max-w-md mx-auto">
                Purchase a mining package to start earning passive income through our powerful mining system.
              </p>
            <Link href="/packages">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                  className="px-8 py-3 bg-gradient-to-r from-[#0EA5E9] to-purple-500 text-white rounded-xl font-semibold shadow-lg shadow-[#0EA5E9]/30 hover:shadow-xl hover:shadow-[#0EA5E9]/40 transition-all"
              >
                  <div className="flex items-center gap-2">
                    <Package className="w-5 h-5" />
                    <span>View Mining Packages</span>
                  </div>
              </motion.button>
            </Link>
          </motion.div>
        )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}