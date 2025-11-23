'use client';

import { useState, useEffect } from 'react';
import { AdminRoute } from '@/components/auth/AdminRoute';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { adminService } from '@/lib/api/admin';
import toast from 'react-hot-toast';
import { motion } from 'framer-motion';
import {
  Users,
  DollarSign,
  TrendingUp,
  UserCheck,
  Search,
  RefreshCw,
  Mail,
  Calendar,
  Zap,
  Wallet,
  Trash2,
  Loader2
} from 'lucide-react';

interface NetworkBalance {
  network: string;
  addresses: Array<{
    address: string;
    balances: {
      native?: {
        balance: string;
        balanceWei?: string;
        symbol: string;
      };
      usdt?: {
        balance: string;
        balanceRaw?: string;
        symbol: string;
      };
    };
    isPrimary?: boolean;
    tokenType?: string;
  }>;
  totalNative: number;
  totalUSDT: number;
}

interface WalletInfo {
  primary?: {
    address: string;
    network: string;
    type?: string;
    tokenType?: string;
    isPrimary: boolean;
  } | null;
  addresses: Array<{
    id: number;
    address: string;
    network: string;
    tokenType: string;
    isPrimary: boolean;
    isVerified: boolean;
  }>;
  userWallets: Array<{
    id: number;
    address: string;
    network: string;
    isPrimary: boolean;
  }>;
  networkBalances?: Record<string, NetworkBalance>;
}

interface User {
  id: number;
  email: string;
  username: string;
  firstName?: string;
  lastName?: string;
  fullName: string;
  phone?: string;
  country?: string;
  balance: number;
  availableBalance: number;
  miningBalance?: number;
  stakingBalance?: number;
  totalEarnings: number;
  totalReferrals: number;
  directReferrals: number;
  referralCode?: string;
  kycStatus: string;
  isActive: boolean;
  createdAt: string;
  miningStatus?: string;
  hashRate?: number;
  investmentAmount?: number;
  wallets?: WalletInfo;
  role?: string;
  isAdmin?: boolean;
}

export default function AdminDashboardPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterKyc, setFilterKyc] = useState<string>('all');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 50,
    total: 0,
    pages: 0
  });
  const [deletingUserId, setDeletingUserId] = useState<number | null>(null);

  useEffect(() => {
    fetchUsers();
  }, [page, searchTerm, filterStatus, filterKyc]);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const params: any = {
        page,
        limit: 50,
        _t: Date.now() // Cache busting parameter
      };
      
      if (searchTerm) {
        params.search = searchTerm;
      }
      
      if (filterStatus !== 'all') {
        params.status = filterStatus;
      }
      
      if (filterKyc !== 'all') {
        params.kycStatus = filterKyc;
      }

      const response = await adminService.getUsers(params);
      
      if (response.data.success) {
        const fetchedUsers = response.data.data.users || [];
        const fetchedPagination = response.data.data.pagination || pagination;
        
        // Ensure balance is properly parsed as number
        const usersWithBalances = fetchedUsers.map((user: any) => {
          // Parse balance - handle string, number, null, undefined
          let balance = 0;
          if (user.balance !== null && user.balance !== undefined) {
            if (typeof user.balance === 'string') {
              balance = parseFloat(user.balance) || 0;
            } else if (typeof user.balance === 'number') {
              balance = isNaN(user.balance) ? 0 : user.balance;
            } else {
              // Handle Decimal types from backend (they have toString method)
              balance = parseFloat(String(user.balance)) || 0;
            }
          }
          
          // Parse other balance fields similarly
          const parseBalance = (val: any) => {
            if (val === null || val === undefined) return 0;
            if (typeof val === 'string') return parseFloat(val) || 0;
            if (typeof val === 'number') return isNaN(val) ? 0 : val;
            return parseFloat(String(val)) || 0;
          };
          
          return {
            ...user,
            balance: balance,
            availableBalance: parseBalance(user.availableBalance ?? user.balance),
            totalEarnings: parseBalance(user.totalEarnings),
            miningBalance: parseBalance(user.miningBalance),
            stakingBalance: parseBalance(user.stakingBalance),
          };
        });
        
        // Debug: Log ALL users' data for checking
        console.log('\n========== FRONTEND BALANCE DEBUG ==========');
        console.log(`Total users fetched: ${usersWithBalances.length}`);
        usersWithBalances.forEach((user, index) => {
          console.log(`\n[Frontend User ${index + 1}/${usersWithBalances.length}] ID: ${user.id}, Email: ${user.email}`);
          console.log('  Balance:', user.balance, 'Type:', typeof user.balance);
          console.log('  Available Balance:', user.availableBalance);
          console.log('  Mining Balance:', user.miningBalance);
          console.log('  Staking Balance:', user.stakingBalance);
          console.log('  Total Earnings:', user.totalEarnings);
          console.log('  Total Referrals:', user.totalReferrals);
          console.log('  Direct Referrals:', user.directReferrals);
          if (user.wallets) {
            console.log('  Primary Wallet:', user.wallets.primary?.address || 'None');
            console.log('  Wallet Network:', user.wallets.primary?.network || 'N/A');
            console.log('  All Wallet Addresses:', user.wallets.addresses.length + user.wallets.userWallets.length, 'total');
            user.wallets.addresses.forEach((w, i) => {
              console.log(`    ${i + 1}. ${w.network} - ${w.address} (${w.tokenType})`);
            });
            user.wallets.userWallets.forEach((w, i) => {
              console.log(`    ${user.wallets.addresses.length + i + 1}. ${w.network} - ${w.address} (UserWallet)`);
            });
            
            // Log blockchain balances by network
            if (user.wallets.networkBalances && Object.keys(user.wallets.networkBalances).length > 0) {
              const totalAssets = calculateTotalBlockchainAssets(user);
              console.log('  Total Blockchain Assets:');
              if (totalAssets.totalUSDT > 0) {
                console.log(`    Total USDT (All Networks): ${totalAssets.totalUSDT.toFixed(2)}`);
              }
              if (totalAssets.nativeTokens.length > 0) {
                totalAssets.nativeTokens.forEach(token => {
                  console.log(`    ${token.symbol} (${token.network}): ${token.amount.toFixed(6)}`);
                });
              }
              
              console.log('  Blockchain Balances by Network:');
              Object.entries(user.wallets.networkBalances).forEach(([network, networkData]) => {
                const netBal = networkData as NetworkBalance;
                console.log(`    ${network.toUpperCase()}:`);
                console.log(`      Total Native: ${netBal.totalNative} ${netBal.addresses[0]?.balances?.native?.symbol || ''}`);
                console.log(`      Total USDT: ${netBal.totalUSDT} USDT`);
                netBal.addresses.forEach((addr, idx) => {
                  console.log(`      Address ${idx + 1} (${addr.address.substring(0, 8)}...):`);
                  if (addr.balances.native) {
                    console.log(`        Native: ${addr.balances.native.balance} ${addr.balances.native.symbol || ''}`);
                  }
                  if (addr.balances.usdt) {
                    console.log(`        USDT: ${addr.balances.usdt.balance} ${addr.balances.usdt.symbol || ''}`);
                  }
                });
              });
            } else {
              console.log('  Blockchain Balances: No balances found');
            }
          } else {
            console.log('  Wallets: No wallet data');
          }
          console.log('  Raw from API:', fetchedUsers[index]);
        });
        console.log('========== End Frontend Debug ==========\n');
        
        // Set new data directly
        setUsers(usersWithBalances);
        setPagination(fetchedPagination);
      }
    } catch (error: any) {
      console.error('Failed to fetch users:', error);
      toast.error(error.response?.data?.message || 'Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const formatCurrency = (amount: number | string | null | undefined) => {
    // Handle null, undefined, NaN, or invalid values
    const numAmount = typeof amount === 'string' ? parseFloat(amount) : (amount || 0);
    const safeAmount = isNaN(numAmount) ? 0 : numAmount;
    
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(safeAmount);
  };

  const calculateTotalBlockchainAssets = (user: User) => {
    if (!user.wallets?.networkBalances || Object.keys(user.wallets.networkBalances).length === 0) {
      return {
        totalUSDT: 0,
        nativeTokens: [] as Array<{ network: string; amount: number; symbol: string }>
      };
    }

    let totalUSDT = 0;
    const nativeTokens: Array<{ network: string; amount: number; symbol: string }> = [];

    Object.entries(user.wallets.networkBalances).forEach(([network, networkData]) => {
      const netBal = networkData as NetworkBalance;
      
      // Sum USDT across all networks
      totalUSDT += parseFloat(netBal.totalUSDT.toString()) || 0;
      
      // Collect native tokens per network
      if (netBal.totalNative > 0) {
        const symbol = netBal.addresses[0]?.balances?.native?.symbol || 
                      (network === 'ethereum' || network === 'sepolia' ? 'ETH' : 
                       network === 'polygon' ? 'MATIC' : 
                       network === 'bsc' ? 'BNB' : 'ETH');
        nativeTokens.push({
          network: network.toUpperCase(),
          amount: parseFloat(netBal.totalNative.toString()) || 0,
          symbol
        });
      }
    });

    return {
      totalUSDT,
      nativeTokens
    };
  };

  const getKycStatusBadge = (status: string) => {
    const statuses: { [key: string]: { label: string; className: string } } = {
      approved: { label: 'Verified', className: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400' },
      pending: { label: 'Pending', className: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400' },
      rejected: { label: 'Rejected', className: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400' },
      none: { label: 'Not Submitted', className: 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-400' }
    };
    
    const statusInfo = statuses[status] || statuses.none;
    
    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusInfo.className}`}>
        {statusInfo.label}
      </span>
    );
  };

  const getStatusBadge = (isActive: boolean) => {
    return isActive ? (
      <span className="px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400">
        Active
      </span>
    ) : (
      <span className="px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400">
        Inactive
      </span>
    );
  };

  const handleDeleteUser = async (userId: number, userEmail: string) => {
    // Confirm deletion
    const confirmed = window.confirm(
      `Are you sure you want to delete the account for ${userEmail}?\n\nThis action cannot be undone and will permanently remove all user data including:\n- Account information\n- Wallet addresses\n- Transaction history\n- Mining data\n- Referral records\n\nType "DELETE" to confirm:`
    );

    if (!confirmed) {
      return;
    }

    const deleteConfirm = window.prompt('Type "DELETE" to confirm account deletion:');
    if (deleteConfirm !== 'DELETE') {
      toast.error('Deletion cancelled. You must type "DELETE" to confirm.');
      return;
    }

    try {
      setDeletingUserId(userId);
      const response = await adminService.deleteUser(userId);

      if (response.data.success) {
        toast.success(`User account ${userEmail} has been deleted successfully`);
        // Remove user from local state immediately
        setUsers(users.filter(u => u.id !== userId));
        // Update pagination total
        setPagination(prev => ({
          ...prev,
          total: prev.total - 1
        }));
        // Refresh to ensure consistency
        await fetchUsers();
      } else {
        toast.error(response.data.message || 'Failed to delete user account');
      }
    } catch (error: any) {
      console.error('Delete user error:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Failed to delete user account';
      toast.error(errorMessage);
    } finally {
      setDeletingUserId(null);
    }
  };

  return (
    <AdminRoute>
      <AdminLayout>
        <div className="space-y-6">
          {/* Header */}
          <div className="flex flex-col md:flex-row md:items-center md:justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
                Users Management
              </h1>
              <p className="text-gray-600 dark:text-gray-400">
                View and manage all platform users with their referral data and statistics
              </p>
            </div>
            <button
              onClick={fetchUsers}
              disabled={loading}
              className="mt-4 md:mt-0 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 flex items-center gap-2"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>

          {/* Filters */}
          <div className="card p-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Search */}
              <div className="sm:col-span-2 lg:col-span-2">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search by email, username, name..."
                    value={searchTerm}
                    onChange={(e) => {
                      setSearchTerm(e.target.value);
                      setPage(1);
                    }}
                    className="w-full pl-10 pr-4 py-2 bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-lg text-gray-900 dark:text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              {/* Status Filter */}
              <div>
                <select
                  value={filterStatus}
                  onChange={(e) => {
                    setFilterStatus(e.target.value);
                    setPage(1);
                  }}
                  className="w-full px-4 py-2 bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-lg text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="all">All Status</option>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>

              {/* KYC Filter */}
              <div>
                <select
                  value={filterKyc}
                  onChange={(e) => {
                    setFilterKyc(e.target.value);
                    setPage(1);
                  }}
                  className="w-full px-4 py-2 bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-lg text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="all">All KYC</option>
                  <option value="approved">Verified</option>
                  <option value="pending">Pending</option>
                  <option value="rejected">Rejected</option>
                  <option value="none">Not Submitted</option>
                </select>
              </div>
            </div>
          </div>

          {/* Stats Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="card p-6"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Users</h3>
                <Users className="w-5 h-5 text-blue-500" />
              </div>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {pagination.total.toLocaleString()}
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="card p-6"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-medium text-gray-600 dark:text-gray-400">Active Users</h3>
                <UserCheck className="w-5 h-5 text-green-500" />
              </div>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {users.filter(u => u.isActive).length}
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="card p-6"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Referrals</h3>
                <TrendingUp className="w-5 h-5 text-purple-500" />
              </div>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {users.reduce((sum, u) => sum + (u.totalReferrals || 0), 0).toLocaleString()}
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="card p-6"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Balance</h3>
                <DollarSign className="w-5 h-5 text-yellow-500" />
              </div>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {formatCurrency(users.reduce((sum, u) => sum + (u.balance || 0), 0))}
              </p>
            </motion.div>
          </div>

          {/* Users Table */}
          <div className="card overflow-hidden">
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <RefreshCw className="w-8 h-8 text-blue-500 animate-spin" />
              </div>
            ) : users.length === 0 ? (
              <div className="text-center py-12">
                <Users className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                  No Users Found
                </h3>
                <p className="text-gray-600 dark:text-gray-400">
                  {searchTerm || filterStatus !== 'all' || filterKyc !== 'all'
                    ? 'Try adjusting your filters'
                    : 'No users registered yet'}
                </p>
              </div>
            ) : (
              <>
                {/* Desktop Table View */}
                <div className="hidden lg:block overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-50 dark:bg-white/5 border-b border-gray-200 dark:border-white/10">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                          User
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                          Balance
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                          Referrals
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                          Earnings
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                          KYC Status
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                          Status
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                          Joined
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white dark:bg-[#0B0F1C] divide-y divide-gray-200 dark:divide-white/10">
                      {users.map((user, index) => (
                        <motion.tr
                          key={user.id}
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: index * 0.05 }}
                          className="hover:bg-gray-50 dark:hover:bg-white/5 transition-colors"
                        >
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="flex items-center">
                              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center text-white font-bold mr-3">
                                {user.fullName?.charAt(0)?.toUpperCase() || user.username?.charAt(0)?.toUpperCase() || 'U'}
                              </div>
                              <div>
                                <div className="text-sm font-medium text-gray-900 dark:text-white">
                                  {user.fullName || user.username}
                                </div>
                                <div className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-2 mt-1">
                                  <span className="flex items-center gap-1">
                                    <Mail className="w-3 h-3" />
                                    {user.email}
                                  </span>
                                </div>
                                {user.username && (
                                  <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                                    @{user.username}
                                  </div>
                                )}
                                {user.referralCode && (
                                  <div className="text-xs text-blue-600 dark:text-blue-400 mt-1 font-mono">
                                    Ref: {user.referralCode}
                                  </div>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="text-sm font-semibold text-gray-900 dark:text-white">
                              {formatCurrency(user.balance || 0)}
                            </div>
                            {user.miningBalance && user.miningBalance > 0 && (
                              <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                                Mining: {formatCurrency(user.miningBalance)}
                              </div>
                            )}
                            {user.stakingBalance && user.stakingBalance > 0 && (
                              <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                                Staking: {formatCurrency(user.stakingBalance)}
                              </div>
                            )}
                            
                            {/* Total Blockchain Assets */}
                            {(() => {
                              const totalAssets = calculateTotalBlockchainAssets(user);
                              const hasBlockchainAssets = totalAssets.totalUSDT > 0 || totalAssets.nativeTokens.length > 0;
                              
                              if (hasBlockchainAssets) {
                                return (
                                  <div className="mt-2 pt-2 border-t border-gray-200 dark:border-white/10">
                                    <div className="text-xs font-semibold text-purple-600 dark:text-purple-400 mb-1 flex items-center gap-1">
                                      <Wallet className="w-3 h-3" />
                                      Total Blockchain Assets:
                                    </div>
                                    <div className="text-xs space-y-1 bg-gradient-to-r from-purple-50 to-blue-50 dark:from-purple-900/20 dark:to-blue-900/20 p-2 rounded-md border border-purple-200 dark:border-purple-800">
                                      {totalAssets.totalUSDT > 0 && (
                                        <div className="font-semibold text-blue-600 dark:text-blue-400">
                                          Total USDT: {totalAssets.totalUSDT.toFixed(2)}
                                        </div>
                                      )}
                                      {totalAssets.nativeTokens.length > 0 && (
                                        <div className="space-y-0.5">
                                          {totalAssets.nativeTokens.map((token, idx) => (
                                            <div key={idx} className="text-green-600 dark:text-green-400">
                                              {token.symbol} ({token.network}): {token.amount.toFixed(6)}
                                            </div>
                                          ))}
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                );
                              }
                              return null;
                            })()}
                            
                            {/* Blockchain Balances by Network */}
                            {user.wallets?.networkBalances && Object.keys(user.wallets.networkBalances).length > 0 && (
                              <div className="mt-2 space-y-2 border-t border-gray-200 dark:border-white/10 pt-2">
                                <div className="text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                                  By Network:
                                </div>
                                {Object.entries(user.wallets.networkBalances).map(([network, networkData]) => {
                                  const netBal = networkData as NetworkBalance;
                                  return (
                                    <div key={network} className="text-xs space-y-1 bg-gray-50 dark:bg-white/5 p-2 rounded-md">
                                      <div className="font-semibold text-gray-700 dark:text-gray-300 uppercase">
                                        {network}
                                      </div>
                                      {netBal.totalNative > 0 && (
                                        <div className="text-green-600 dark:text-green-400">
                                          {netBal.addresses[0]?.balances?.native?.symbol || 'ETH'}: {parseFloat(netBal.totalNative.toString()).toFixed(6)}
                                        </div>
                                      )}
                                      {netBal.totalUSDT > 0 && (
                                        <div className="text-blue-600 dark:text-blue-400">
                                          USDT: {parseFloat(netBal.totalUSDT.toString()).toFixed(2)}
                                        </div>
                                      )}
                                      {netBal.totalNative === 0 && netBal.totalUSDT === 0 && (
                                        <div className="text-gray-400 text-xs">No balance</div>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                            
                            {user.wallets?.primary?.address && (
                              <div className="text-xs text-blue-600 dark:text-blue-400 flex items-center gap-1 mt-1 font-mono">
                                <Wallet className="w-3 h-3" />
                                <span className="truncate max-w-[150px]" title={user.wallets.primary.address}>
                                  {user.wallets.primary.address.substring(0, 6)}...{user.wallets.primary.address.slice(-4)}
                                </span>
                                <span className="text-gray-500">({user.wallets.primary.network})</span>
                              </div>
                            )}
                            {user.investmentAmount && user.investmentAmount > 0 && (
                              <div className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1 mt-1">
                                Invested: {formatCurrency(user.investmentAmount)}
                              </div>
                            )}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="flex flex-col gap-1">
                              <div className="text-sm font-semibold text-gray-900 dark:text-white flex items-center gap-1">
                                <Users className="w-4 h-4 text-purple-500" />
                                {user.totalReferrals || 0} Total
                              </div>
                              {user.directReferrals && user.directReferrals > 0 && (
                                <div className="text-xs text-gray-500 dark:text-gray-400">
                                  {user.directReferrals} Direct
                                </div>
                              )}
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="text-sm font-semibold text-green-600 dark:text-green-400">
                              {formatCurrency(user.totalEarnings || 0)}
                            </div>
                            {user.hashRate && user.hashRate > 0 && (
                              <div className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1 mt-1">
                                <Zap className="w-3 h-3" />
                                {user.hashRate.toLocaleString()} H/s
                              </div>
                            )}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            {getKycStatusBadge(user.kycStatus)}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            {getStatusBadge(user.isActive)}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="text-sm text-gray-900 dark:text-white flex items-center gap-1">
                              <Calendar className="w-4 h-4 text-gray-400" />
                              {formatDate(user.createdAt)}
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <button
                              onClick={() => handleDeleteUser(user.id, user.email)}
                              disabled={deletingUserId === user.id || user.role === 'admin' || user.role === 'super_admin' || user.isAdmin}
                              className="inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 hover:bg-red-100 dark:hover:bg-red-900/30 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                              title={user.role === 'admin' || user.role === 'super_admin' || user.isAdmin ? 'Cannot delete admin users' : 'Delete user account'}
                            >
                              {deletingUserId === user.id ? (
                                <>
                                  <Loader2 className="w-4 h-4 animate-spin" />
                                  Deleting...
                                </>
                              ) : (
                                <>
                                  <Trash2 className="w-4 h-4" />
                                  Delete
                                </>
                              )}
                            </button>
                          </td>
                        </motion.tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Card View */}
                <div className="lg:hidden space-y-4 p-4">
                  {users.map((user, index) => (
                    <motion.div
                      key={user.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.05 }}
                      className="bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-lg p-4 space-y-4"
                    >
                      {/* User Info */}
                      <div className="flex items-start gap-3">
                        <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center text-white font-bold flex-shrink-0">
                          {user.fullName?.charAt(0)?.toUpperCase() || user.username?.charAt(0)?.toUpperCase() || 'U'}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-base font-semibold text-gray-900 dark:text-white truncate">
                            {user.fullName || user.username}
                          </div>
                          <div className="text-sm text-gray-500 dark:text-gray-400 truncate flex items-center gap-1 mt-1">
                            <Mail className="w-3 h-3 flex-shrink-0" />
                            {user.email}
                          </div>
                          {user.username && (
                            <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                              @{user.username}
                            </div>
                          )}
                          {user.referralCode && (
                            <div className="text-xs text-blue-600 dark:text-blue-400 mt-1 font-mono">
                              Ref: {user.referralCode}
                            </div>
                          )}
                        </div>
                        <div className="flex flex-col gap-1">
                          {getKycStatusBadge(user.kycStatus)}
                          {getStatusBadge(user.isActive)}
                        </div>
                      </div>

                      {/* Stats Grid */}
                      <div className="grid grid-cols-2 gap-4 pt-2 border-t border-gray-200 dark:border-white/10">
                        <div>
                          <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">Balance</div>
                          <div className="text-base font-semibold text-gray-900 dark:text-white">
                            {formatCurrency(user.balance || 0)}
                          </div>
                          {user.miningBalance && user.miningBalance > 0 && (
                            <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                              Mining: {formatCurrency(user.miningBalance)}
                            </div>
                          )}
                          {user.stakingBalance && user.stakingBalance > 0 && (
                            <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                              Staking: {formatCurrency(user.stakingBalance)}
                            </div>
                          )}
                          
                          {/* Total Blockchain Assets */}
                          {(() => {
                            const totalAssets = calculateTotalBlockchainAssets(user);
                            const hasBlockchainAssets = totalAssets.totalUSDT > 0 || totalAssets.nativeTokens.length > 0;
                            
                            if (hasBlockchainAssets) {
                              return (
                                <div className="mt-2 pt-2 border-t border-gray-200 dark:border-white/10">
                                  <div className="text-xs font-semibold text-purple-600 dark:text-purple-400 mb-1 flex items-center gap-1">
                                    <Wallet className="w-3 h-3" />
                                    Total Blockchain Assets:
                                  </div>
                                  <div className="text-xs space-y-1 bg-gradient-to-r from-purple-50 to-blue-50 dark:from-purple-900/20 dark:to-blue-900/20 p-2 rounded-md border border-purple-200 dark:border-purple-800">
                                    {totalAssets.totalUSDT > 0 && (
                                      <div className="font-semibold text-blue-600 dark:text-blue-400">
                                        Total USDT: {totalAssets.totalUSDT.toFixed(2)}
                                      </div>
                                    )}
                                    {totalAssets.nativeTokens.length > 0 && (
                                      <div className="space-y-0.5">
                                        {totalAssets.nativeTokens.map((token, idx) => (
                                          <div key={idx} className="text-green-600 dark:text-green-400">
                                            {token.symbol} ({token.network}): {token.amount.toFixed(6)}
                                          </div>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                </div>
                              );
                            }
                            return null;
                          })()}
                          
                          {/* Blockchain Balances by Network */}
                          {user.wallets?.networkBalances && Object.keys(user.wallets.networkBalances).length > 0 && (
                            <div className="mt-2 space-y-2 border-t border-gray-200 dark:border-white/10 pt-2">
                              <div className="text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                                By Network:
                              </div>
                              {Object.entries(user.wallets.networkBalances).map(([network, networkData]) => {
                                const netBal = networkData as NetworkBalance;
                                return (
                                  <div key={network} className="text-xs space-y-1 bg-gray-50 dark:bg-white/5 p-2 rounded-md">
                                    <div className="font-semibold text-gray-700 dark:text-gray-300 uppercase">
                                      {network}
                                    </div>
                                    {netBal.totalNative > 0 && (
                                      <div className="text-green-600 dark:text-green-400">
                                        {netBal.addresses[0]?.balances?.native?.symbol || 'ETH'}: {parseFloat(netBal.totalNative.toString()).toFixed(6)}
                                      </div>
                                    )}
                                    {netBal.totalUSDT > 0 && (
                                      <div className="text-blue-600 dark:text-blue-400">
                                        USDT: {parseFloat(netBal.totalUSDT.toString()).toFixed(2)}
                                      </div>
                                    )}
                                    {netBal.totalNative === 0 && netBal.totalUSDT === 0 && (
                                      <div className="text-gray-400 text-xs">No balance</div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          )}
                          
                          {user.wallets?.primary?.address && (
                            <div className="text-xs text-blue-600 dark:text-blue-400 flex items-center gap-1 mt-1 font-mono">
                              <Wallet className="w-3 h-3" />
                              <span className="truncate" title={user.wallets.primary.address}>
                                {user.wallets.primary.address.substring(0, 6)}...{user.wallets.primary.address.slice(-4)}
                              </span>
                            </div>
                          )}
                          {user.investmentAmount && user.investmentAmount > 0 && (
                            <div className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1 mt-1">
                              Invested: {formatCurrency(user.investmentAmount)}
                            </div>
                          )}
                        </div>
                        <div>
                          <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">Earnings</div>
                          <div className="text-base font-semibold text-green-600 dark:text-green-400">
                            {formatCurrency(user.totalEarnings || 0)}
                          </div>
                          {user.hashRate && user.hashRate > 0 && (
                            <div className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1 mt-1">
                              <Zap className="w-3 h-3" />
                              {user.hashRate.toLocaleString()} H/s
                            </div>
                          )}
                        </div>
                        <div>
                          <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">Total Referrals</div>
                          <div className="text-base font-semibold text-gray-900 dark:text-white flex items-center gap-1">
                            <Users className="w-4 h-4 text-purple-500" />
                            {user.totalReferrals || 0}
                          </div>
                          {user.directReferrals && user.directReferrals > 0 && (
                            <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                              {user.directReferrals} Direct
                            </div>
                          )}
                        </div>
                        <div>
                          <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">Joined</div>
                          <div className="text-base font-semibold text-gray-900 dark:text-white flex items-center gap-1">
                            <Calendar className="w-4 h-4 text-gray-400" />
                            {formatDate(user.createdAt)}
                          </div>
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="pt-2 border-t border-gray-200 dark:border-white/10">
                        <button
                          onClick={() => handleDeleteUser(user.id, user.email)}
                          disabled={deletingUserId === user.id || user.role === 'admin' || user.role === 'super_admin' || user.isAdmin}
                          className="w-full flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 hover:bg-red-100 dark:hover:bg-red-900/30 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                          title={user.role === 'admin' || user.role === 'super_admin' || user.isAdmin ? 'Cannot delete admin users' : 'Delete user account'}
                        >
                          {deletingUserId === user.id ? (
                            <>
                              <Loader2 className="w-4 h-4 animate-spin" />
                              Deleting...
                            </>
                          ) : (
                            <>
                              <Trash2 className="w-4 h-4" />
                              Delete Account
                            </>
                          )}
                        </button>
                      </div>
                    </motion.div>
                  ))}
                </div>

                {/* Pagination */}
                {pagination.pages > 1 && (
                  <div className="px-4 md:px-6 py-4 border-t border-gray-200 dark:border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="text-sm text-gray-700 dark:text-gray-300 text-center sm:text-left">
                      Showing {((page - 1) * pagination.limit) + 1} to {Math.min(page * pagination.limit, pagination.total)} of {pagination.total} users
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => setPage(p => Math.max(1, p - 1))}
                        disabled={page === 1}
                        className="px-4 py-2 bg-gray-100 dark:bg-white/5 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-200 dark:hover:bg-white/10 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                      >
                        Previous
                      </button>
                      <button
                        onClick={() => setPage(p => Math.min(pagination.pages, p + 1))}
                        disabled={page === pagination.pages}
                        className="px-4 py-2 bg-gray-100 dark:bg-white/5 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-200 dark:hover:bg-white/10 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </AdminLayout>
    </AdminRoute>
  );
}
