'use client';

import { useState, useEffect } from 'react';
import { AdminRoute } from '@/components/auth/AdminRoute';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { adminService } from '@/lib/api/admin';
import toast from 'react-hot-toast';
import { motion, AnimatePresence } from 'framer-motion';
import {
  User,
  Wallet,
  DollarSign,
  Send,
  RefreshCw,
  TrendingUp,
  Copy,
  CheckCircle,
  Clock,
  ExternalLink,
  Loader2,
  ArrowUpRight,
  ArrowDownRight,
  Shield
} from 'lucide-react';

interface AdminProfile {
  id: number;
  username: string;
  email: string;
  first_name?: string;
  last_name?: string;
  balance: number;
  wallets?: {
    addresses: Array<{
      id: number;
      address: string;
      network: string;
      is_primary: boolean;
      created_at: string;
    }>;
    networkBalances?: Record<string, {
      network: string;
      addresses: Array<{
        address: string;
        balances: {
          native?: { balance: string; symbol: string };
          usdt?: { balance: string; symbol: string };
        };
        isPrimary: boolean;
      }>;
      totalNative: number;
      totalUSDT: number;
    }>;
  };
  recentTransactions?: Array<{
    id: number;
    type: string;
    amount: number;
    currency: string;
    status: string;
    description: string;
    created_at: string;
    reference_id?: string;
  }>;
}

export default function AdminProfilePage() {
  const [profile, setProfile] = useState<AdminProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [transferring, setTransferring] = useState(false);
  const [copiedAddress, setCopiedAddress] = useState<string | null>(null);

  const [transferForm, setTransferForm] = useState({
    to_address: '',
    amount: 0,
    network: 'ethereum',
    token_type: 'usdt',
    notes: '',
  });

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      setRefreshing(true);
      const response = await adminService.getProfile();
      if (response.data.success) {
        setProfile(response.data.data);
      }
    } catch (error: any) {
      console.error('Failed to fetch profile:', error);
      toast.error(error.response?.data?.message || 'Failed to load profile');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleTransfer = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!transferForm.to_address || !transferForm.amount || transferForm.amount <= 0) {
      toast.error('Please fill in all required fields');
      return;
    }

    if (!transferForm.to_address.match(/^0x[a-fA-F0-9]{40}$/)) {
      toast.error('Invalid recipient address format');
      return;
    }

    if (!profile || profile.balance < transferForm.amount) {
      toast.error('Insufficient balance');
      return;
    }

    try {
      setTransferring(true);
      const response = await adminService.transfer(transferForm);
      
      if (response.data.success) {
        toast.success(response.data.message || 'Transfer completed successfully!');
        setShowTransferModal(false);
        setTransferForm({
          to_address: '',
          amount: 0,
          network: 'ethereum',
          token_type: 'usdt',
          notes: '',
        });
        // Refresh profile to update balance
        fetchProfile();
      }
    } catch (error: any) {
      console.error('Transfer error:', error);
      toast.error(error.response?.data?.message || 'Failed to process transfer');
    } finally {
      setTransferring(false);
    }
  };

  const copyToClipboard = (text: string, addressType: string) => {
    navigator.clipboard.writeText(text);
    setCopiedAddress(addressType);
    toast.success('Address copied to clipboard!');
    setTimeout(() => setCopiedAddress(null), 2000);
  };

  const calculateTotalBlockchainAssets = () => {
    if (!profile?.wallets?.networkBalances) return { totalUSDT: 0, nativeTokens: [] };

    let totalUSDT = 0;
    const nativeTokens: Array<{ network: string; amount: number; symbol: string }> = [];

    Object.entries(profile.wallets.networkBalances).forEach(([network, networkData]) => {
      totalUSDT += networkData.totalUSDT || 0;
      
      if (networkData.totalNative > 0) {
        const symbol = networkData.addresses[0]?.balances?.native?.symbol ||
          (network === 'ethereum' || network === 'sepolia' ? 'ETH' :
           network === 'polygon' ? 'MATIC' :
           network === 'bsc' ? 'BNB' : 'ETH');
        nativeTokens.push({
          network: network.toUpperCase(),
          amount: networkData.totalNative,
          symbol
        });
      }
    });

    return { totalUSDT, nativeTokens };
  };

  const getTransactionIcon = (type: string) => {
    if (type === 'transfer') return ArrowUpRight;
    if (type === 'package_payment') return ArrowDownRight;
    return TrendingUp;
  };

  const getTransactionColor = (type: string) => {
    if (type === 'transfer') return 'text-red-500';
    if (type === 'package_payment') return 'text-green-500';
    return 'text-blue-500';
  };

  if (loading) {
    return (
      <AdminRoute>
        <AdminLayout>
          <div className="flex items-center justify-center min-h-screen">
            <Loader2 className="w-8 h-8 text-[#0EA5E9] animate-spin" />
          </div>
        </AdminLayout>
      </AdminRoute>
    );
  }

  if (!profile) {
    return (
      <AdminRoute>
        <AdminLayout>
          <div className="text-center py-12">
            <p className="text-gray-500 dark:text-gray-400">Failed to load profile</p>
          </div>
        </AdminLayout>
      </AdminRoute>
    );
  }

  const totalAssets = calculateTotalBlockchainAssets();

  return (
    <AdminRoute>
      <AdminLayout>
        <div className="space-y-6">
          <div className="max-w-7xl mx-auto space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-gray-900 dark:text-white mb-2">
                  Profile & Wallet
                </h1>
                <p className="text-sm sm:text-base text-gray-600 dark:text-gray-400">
                  Manage your admin account and transfer funds
                </p>
              </div>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={fetchProfile}
                disabled={refreshing}
                className="px-4 py-2 bg-gradient-to-r from-[#0EA5E9] to-purple-500 text-white rounded-xl font-medium shadow-lg hover:shadow-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </motion.button>
            </div>

            {/* Profile Info Card */}
            <div className="bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl p-6 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-gradient-to-r from-[#0EA5E9] to-purple-500 flex items-center justify-center flex-shrink-0">
                  <Shield className="w-8 h-8 sm:w-10 sm:h-10 text-white" />
                </div>
                <div className="flex-1">
                  <h2 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white">
                    {profile.first_name || profile.last_name
                      ? `${profile.first_name || ''} ${profile.last_name || ''}`.trim()
                      : profile.username}
                  </h2>
                  <p className="text-sm sm:text-base text-gray-500 dark:text-gray-400 mt-1">
                    {profile.email}
                  </p>
                  <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                    Username: {profile.username}
                  </p>
                </div>
              </div>
            </div>

            {/* Balance Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
              {/* Internal Balance */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-gradient-to-br from-[#0EA5E9] to-blue-600 rounded-xl p-6 text-white shadow-lg"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="p-3 bg-white/20 rounded-lg">
                    <DollarSign className="w-6 h-6" />
                  </div>
                </div>
                <p className="text-sm opacity-90 mb-1">Internal Balance</p>
                <p className="text-2xl sm:text-3xl font-bold">
                  ${parseFloat(profile.balance?.toString() || '0').toFixed(2)}
                </p>
                <p className="text-xs opacity-75 mt-2">From approved packages</p>
              </motion.div>

              {/* Total USDT */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="bg-gradient-to-br from-green-500 to-emerald-600 rounded-xl p-6 text-white shadow-lg"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="p-3 bg-white/20 rounded-lg">
                    <Wallet className="w-6 h-6" />
                  </div>
                </div>
                <p className="text-sm opacity-90 mb-1">Total USDT</p>
                <p className="text-2xl sm:text-3xl font-bold">
                  {totalAssets.totalUSDT.toFixed(2)}
                </p>
                <p className="text-xs opacity-75 mt-2">Across all networks</p>
              </motion.div>

              {/* Native Tokens */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="bg-gradient-to-br from-purple-500 to-pink-600 rounded-xl p-6 text-white shadow-lg"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="p-3 bg-white/20 rounded-lg">
                    <TrendingUp className="w-6 h-6" />
                  </div>
                </div>
                <p className="text-sm opacity-90 mb-1">Native Tokens</p>
                <div className="space-y-1">
                  {totalAssets.nativeTokens.length > 0 ? (
                    totalAssets.nativeTokens.map((token, idx) => (
                      <p key={idx} className="text-lg font-semibold">
                        {token.amount.toFixed(6)} {token.symbol}
                      </p>
                    ))
                  ) : (
                    <p className="text-lg font-semibold">0.000000</p>
                  )}
                </div>
                <p className="text-xs opacity-75 mt-2">ETH, MATIC, BNB</p>
              </motion.div>
            </div>

            {/* Wallet Addresses */}
            {profile.wallets?.addresses && profile.wallets.addresses.length > 0 && (
              <div className="bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl p-6 shadow-sm">
                <h3 className="text-lg sm:text-xl font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                  <Wallet className="w-5 h-5 text-[#0EA5E9]" />
                  Wallet Addresses
                </h3>
                <div className="space-y-3">
                  {profile.wallets.addresses.map((wallet) => (
                    <div
                      key={wallet.id}
                      className="p-4 bg-gray-50 dark:bg-white/5 rounded-lg border border-gray-200 dark:border-white/10"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-xs sm:text-sm font-medium text-gray-600 dark:text-gray-400 uppercase">
                              {wallet.network}
                            </span>
                            {wallet.is_primary && (
                              <span className="px-2 py-0.5 bg-green-500/20 text-green-600 dark:text-green-400 text-xs rounded-full">
                                Primary
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            <p className="text-sm sm:text-base font-mono text-gray-900 dark:text-white truncate">
                              {wallet.address}
                            </p>
                            <button
                              onClick={() => copyToClipboard(wallet.address, `wallet-${wallet.id}`)}
                              className="p-1.5 hover:bg-gray-200 dark:hover:bg-white/10 rounded transition-colors"
                            >
                              {copiedAddress === `wallet-${wallet.id}` ? (
                                <CheckCircle className="w-4 h-4 text-green-500" />
                              ) : (
                                <Copy className="w-4 h-4 text-gray-500 dark:text-gray-400" />
                              )}
                            </button>
                          </div>
                        </div>
                        {profile.wallets?.networkBalances?.[wallet.network] && (
                          <div className="text-right">
                            <div className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mb-1">
                              USDT: {profile.wallets.networkBalances[wallet.network].totalUSDT.toFixed(2)}
                            </div>
                            <div className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">
                              {wallet.network === 'ethereum' ? 'ETH' : wallet.network === 'polygon' ? 'MATIC' : 'BNB'}:{' '}
                              {profile.wallets.networkBalances[wallet.network].totalNative.toFixed(6)}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Transfer Button */}
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => setShowTransferModal(true)}
              className="w-full sm:w-auto px-6 py-3 bg-gradient-to-r from-[#0EA5E9] to-purple-500 text-white rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-2"
            >
              <Send className="w-5 h-5" />
              <span>Transfer Funds</span>
            </motion.button>

            {/* Recent Transactions */}
            <div className="bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl p-6 shadow-sm">
              <h3 className="text-lg sm:text-xl font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                <Clock className="w-5 h-5 text-[#0EA5E9]" />
                Recent Transactions
              </h3>
              {profile.recentTransactions && profile.recentTransactions.length > 0 ? (
                <div className="space-y-3">
                  {profile.recentTransactions.map((transaction) => {
                    const Icon = getTransactionIcon(transaction.type);
                    const iconColor = getTransactionColor(transaction.type);
                    return (
                      <motion.div
                        key={transaction.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="p-4 bg-gray-50 dark:bg-white/5 rounded-lg border border-gray-200 dark:border-white/10"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                          <div className="flex items-start gap-3">
                            <div className={`p-2 rounded-lg ${iconColor} bg-opacity-10`}>
                              <Icon className={`w-5 h-5 ${iconColor}`} />
                            </div>
                            <div className="flex-1">
                              <p className="text-sm sm:text-base font-medium text-gray-900 dark:text-white">
                                {transaction.description || transaction.type}
                              </p>
                              <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-1 capitalize">
                                {transaction.type.replace('_', ' ')}
                              </p>
                              {transaction.reference_id && (
                                <div className="flex items-center gap-2 mt-1">
                                  <p className="text-xs text-gray-400 dark:text-gray-500 font-mono">
                                    {transaction.reference_id.substring(0, 20)}...
                                  </p>
                                  <button
                                    onClick={() => copyToClipboard(transaction.reference_id!, `tx-${transaction.id}`)}
                                    className="p-1 hover:bg-gray-200 dark:hover:bg-white/10 rounded"
                                  >
                                    {copiedAddress === `tx-${transaction.id}` ? (
                                      <CheckCircle className="w-3 h-3 text-green-500" />
                                    ) : (
                                      <Copy className="w-3 h-3 text-gray-400" />
                                    )}
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                          <div className="flex flex-col sm:items-end gap-1">
                            <p className={`text-base sm:text-lg font-bold ${iconColor}`}>
                              {transaction.type === 'transfer' ? '-' : '+'}$
                              {parseFloat(transaction.amount.toString()).toFixed(2)}
                            </p>
                            <p className="text-xs text-gray-500 dark:text-gray-400">
                              {transaction.currency}
                            </p>
                            <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">
                              {transaction.created_at
                                ? new Date(transaction.created_at).toLocaleString('en-US', {
                                    year: 'numeric',
                                    month: 'short',
                                    day: 'numeric',
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })
                                : 'N/A'}
                            </p>
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                  No recent transactions
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Transfer Modal */}
        <AnimatePresence>
          {showTransferModal && (
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="bg-white dark:bg-[#0B0F1C] rounded-xl p-4 sm:p-6 max-w-md w-full border border-gray-200 dark:border-white/10 shadow-2xl"
              >
                <h3 className="text-lg sm:text-xl font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                  <Send className="w-5 h-5 text-[#0EA5E9]" />
                  Transfer Funds
                </h3>

                <form onSubmit={handleTransfer} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Recipient Address
                    </label>
                    <input
                      type="text"
                      value={transferForm.to_address}
                      onChange={(e) =>
                        setTransferForm({ ...transferForm, to_address: e.target.value })
                      }
                      placeholder="0x..."
                      required
                      className="w-full p-3 bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl text-gray-900 dark:text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-[#0EA5E9] text-sm sm:text-base"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Amount
                    </label>
                    <input
                      type="number"
                      step="0.000001"
                      min="0"
                      max={profile.balance}
                      value={transferForm.amount}
                      onChange={(e) =>
                        setTransferForm({ ...transferForm, amount: parseFloat(e.target.value) || 0 })
                      }
                      placeholder="0.00"
                      required
                      className="w-full p-3 bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl text-gray-900 dark:text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-[#0EA5E9] text-sm sm:text-base"
                    />
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                      Available: ${parseFloat(profile.balance?.toString() || '0').toFixed(2)}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Network
                      </label>
                      <select
                        value={transferForm.network}
                        onChange={(e) =>
                          setTransferForm({ ...transferForm, network: e.target.value })
                        }
                        className="w-full p-3 bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0EA5E9] text-sm sm:text-base"
                      >
                        <option value="ethereum">Ethereum</option>
                        <option value="polygon">Polygon</option>
                        <option value="bsc">BSC</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Token Type
                      </label>
                      <select
                        value={transferForm.token_type}
                        onChange={(e) =>
                          setTransferForm({ ...transferForm, token_type: e.target.value })
                        }
                        className="w-full p-3 bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0EA5E9] text-sm sm:text-base"
                      >
                        <option value="usdt">USDT</option>
                        <option value="native">Native Token</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Notes (Optional)
                    </label>
                    <textarea
                      value={transferForm.notes}
                      onChange={(e) =>
                        setTransferForm({ ...transferForm, notes: e.target.value })
                      }
                      placeholder="Transaction notes..."
                      rows={3}
                      className="w-full p-3 bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl text-gray-900 dark:text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-[#0EA5E9] resize-none text-sm sm:text-base"
                    />
                  </div>

                  <div className="flex gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setShowTransferModal(false);
                        setTransferForm({
                          to_address: '',
                          amount: 0,
                          network: 'ethereum',
                          token_type: 'usdt',
                          notes: '',
                        });
                      }}
                      className="flex-1 px-4 py-2.5 sm:py-3 bg-gray-100 dark:bg-white/5 text-gray-700 dark:text-gray-300 rounded-xl font-medium hover:bg-gray-200 dark:hover:bg-white/10 transition-colors text-sm sm:text-base"
                    >
                      Cancel
                    </button>
                    <motion.button
                      type="submit"
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      disabled={transferring}
                      className="flex-1 px-4 py-2.5 sm:py-3 bg-gradient-to-r from-[#0EA5E9] to-purple-500 text-white rounded-xl font-medium shadow-lg hover:shadow-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-sm sm:text-base"
                    >
                      {transferring ? (
                        <>
                          <Loader2 className="w-5 h-5 animate-spin" />
                          <span>Processing...</span>
                        </>
                      ) : (
                        <>
                          <Send className="w-5 h-5" />
                          <span>Transfer</span>
                        </>
                      )}
                    </motion.button>
                  </div>
                </form>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </AdminLayout>
    </AdminRoute>
  );
}

