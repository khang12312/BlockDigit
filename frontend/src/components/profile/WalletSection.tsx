'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Copy, Check, Wallet, Send, Download, Eye, EyeOff, ArrowRight } from 'lucide-react';
import { walletService } from '@/lib/api/wallet';
import toast from 'react-hot-toast';
import Link from 'next/link';

interface User {
  _id: string;
  firstName: string;
  lastName: string;
  username: string;
  email: string;
  walletAddress?: string;
  walletType: string;
  encryptedPrivateKey?: string;
  availableBalance: number;
  totalEarnings: number;
  investmentAmount: number;
  [key: string]: any;
}

interface WalletSectionProps {
  user: User;
  expanded?: boolean;
}

export default function WalletSection({ user, expanded = false }: WalletSectionProps) {
  const [showPrivateKey, setShowPrivateKey] = useState(false);
  const [copied, setCopied] = useState('');
  const [walletAddress, setWalletAddress] = useState<string>(user.walletAddress || '');
  const [walletType, setWalletType] = useState<string>(user.walletType || 'non-custodial');
  const [isLoadingWallet, setIsLoadingWallet] = useState(false);

  useEffect(() => {
    // Fetch wallet data from API
    const fetchWalletData = async () => {
      try {
        setIsLoadingWallet(true);
        const response = await walletService.getBalance();
        if (response.success && response.data.walletAddress) {
          setWalletAddress(response.data.walletAddress);
          setWalletType(response.data.walletType || 'non-custodial');
        }
      } catch (error) {
        console.error('Failed to fetch wallet data:', error);
      } finally {
        setIsLoadingWallet(false);
      }
    };

    if (expanded) {
      fetchWalletData();
    }
  }, [expanded]);

  const copyToClipboard = async (text: string, type: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(type);
      toast.success('Copied to clipboard');
      setTimeout(() => setCopied(''), 2000);
    } catch (err) {
      toast.error('Failed to copy');
      console.error('Failed to copy:', err);
    }
  };

  const truncateAddress = (address: string) => {
    if (!address) return 'No address';
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className={`card p-6 ${expanded ? 'col-span-full' : ''}`}
    >
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#0EA5E9] to-[#3B82F6] flex items-center justify-center">
            <Wallet className="w-6 h-6 text-white" />
          </div>
          <div>
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
            Wallet
        </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400">Manage your funds</p>
          </div>
        </div>
        <div className={`px-3 py-1 rounded-lg text-xs font-medium border ${
          walletType === 'custodial' 
            ? 'bg-[#0EA5E9]/20 text-[#0EA5E9] border-[#0EA5E9]/30' 
            : 'bg-green-500/20 text-green-500 dark:text-green-400 border-green-500/30'
        }`}>
          {walletType === 'custodial' ? 'Custodial' : 'Non-Custodial'}
        </div>
      </div>

      {/* Wallet Address */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
          Wallet Address
        </label>
        <div className="flex items-center gap-2">
          <div className="flex-1 input font-mono text-sm bg-gray-50 dark:bg-white/5 text-gray-900 dark:text-white border-gray-200 dark:border-white/10">
            {isLoadingWallet ? (
              <span className="text-gray-500">Loading...</span>
            ) : expanded ? walletAddress || 'No address' : truncateAddress(walletAddress || '')}
          </div>
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => copyToClipboard(walletAddress || '', 'address')}
            disabled={!walletAddress || isLoadingWallet}
            className="p-3 rounded-xl bg-gray-100 dark:bg-white/5 hover:bg-gray-200 dark:hover:bg-white/10 border border-gray-200 dark:border-white/10 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {copied === 'address' ? (
              <Check className="w-5 h-5 text-green-500 dark:text-green-400" />
            ) : (
              <Copy className="w-5 h-5 text-gray-600 dark:text-gray-400" />
            )}
          </motion.button>
        </div>
      </div>

      {/* Balance Information */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <motion.div
          whileHover={{ scale: 1.02 }}
          className="card p-4 border-[#0EA5E9]/30 bg-gray-50 dark:bg-white/5"
        >
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs text-gray-600 dark:text-gray-400 mb-1">Available Balance</div>
              <div className="text-2xl font-bold text-gray-900 dark:text-white">
                ${((user.availableBalance || 0) as number).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
            </div>
            <Wallet className="w-8 h-8 text-[#0EA5E9]" />
          </div>
        </motion.div>
        <motion.div
          whileHover={{ scale: 1.02 }}
          className="card p-4 border-green-500/30 bg-gray-50 dark:bg-white/5"
        >
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs text-gray-600 dark:text-gray-400 mb-1">Total Earnings</div>
              <div className="text-2xl font-bold text-gray-900 dark:text-white">
                ${((user.totalEarnings || 0) as number).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
            </div>
            <div className="w-8 h-8 rounded-full bg-green-500/20 flex items-center justify-center">
              <span className="text-green-500 dark:text-green-400 text-xl">↑</span>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Investment Information */}
      <motion.div
        whileHover={{ scale: 1.02 }}
        className="card p-4 mb-6 border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-white/5"
      >
        <div className="flex items-center justify-between">
          <div>
            <div className="text-xs text-gray-600 dark:text-gray-400 mb-1">Investment Amount</div>
            <div className="text-xl font-bold text-gray-900 dark:text-white">
              ${((user.investmentAmount || 0) as number).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <div className="text-xs text-gray-500 dark:text-gray-500 mt-1">
              Minimum: $100
            </div>
          </div>
          <div className="w-8 h-8 rounded-full bg-[#0EA5E9]/20 flex items-center justify-center">
            <span className="text-[#0EA5E9] text-xl">💎</span>
          </div>
        </div>
      </motion.div>

      {expanded && (
        <>
          {/* Wallet Actions */}
          <div className="border-t border-gray-200 dark:border-white/10 pt-6 mb-6">
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Quick Actions</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Link href="/wallet/send">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="w-full card p-4 hover:bg-gray-100 dark:hover:bg-white/8 transition-colors text-center border-gray-200 dark:border-white/10"
                >
                  <Send className="w-8 h-8 text-[#0EA5E9] mx-auto mb-2" />
                  <div className="font-medium text-gray-900 dark:text-white">Send</div>
                  <div className="text-xs text-gray-600 dark:text-gray-400 mt-1">Transfer funds</div>
                </motion.button>
              </Link>
              <Link href="/wallet/receive">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="w-full card p-4 hover:bg-gray-100 dark:hover:bg-white/8 transition-colors text-center border-gray-200 dark:border-white/10"
                >
                  <Download className="w-8 h-8 text-green-500 dark:text-green-400 mx-auto mb-2" />
                  <div className="font-medium text-gray-900 dark:text-white">Receive</div>
                  <div className="text-xs text-gray-600 dark:text-gray-400 mt-1">Get funds</div>
                </motion.button>
              </Link>
              <Link href="/wallet">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="w-full card p-4 hover:bg-gray-100 dark:hover:bg-white/8 transition-colors text-center border-gray-200 dark:border-white/10"
                >
                  <ArrowRight className="w-8 h-8 text-[#0EA5E9] mx-auto mb-2" />
                  <div className="font-medium text-gray-900 dark:text-white">Exchange</div>
                  <div className="text-xs text-gray-600 dark:text-gray-400 mt-1">Swap tokens</div>
                </motion.button>
              </Link>
            </div>
          </div>

          {/* Security Information */}
          {walletType === 'custodial' && (
            <div className="border-t border-gray-200 dark:border-white/10 pt-6">
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Security</h3>
              
              <div className="card p-4 mb-4 border-yellow-500/30 bg-yellow-500/10">
                <div className="flex items-start gap-3">
                  <span className="text-yellow-500 dark:text-yellow-400 text-xl">⚠️</span>
                  <div>
                    <div className="font-medium text-yellow-600 dark:text-yellow-400 mb-1">Custodial Wallet</div>
                    <div className="text-sm text-gray-600 dark:text-gray-400">
                      Your private keys are securely managed by BlockDigit Wallet. 
                      This provides convenience but means we have control over your funds.
                    </div>
                  </div>
                </div>
              </div>

              {/* Private Key Section */}
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Encrypted Private Key
                  </label>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 input font-mono text-sm bg-gray-50 dark:bg-white/5 text-gray-900 dark:text-white border-gray-200 dark:border-white/10">
                      {showPrivateKey ? 
                        (user.encryptedPrivateKey || 'Not available') : 
                        '••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••'
                      }
                    </div>
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => setShowPrivateKey(!showPrivateKey)}
                      className="p-3 rounded-xl bg-gray-100 dark:bg-white/5 hover:bg-gray-200 dark:hover:bg-white/10 border border-gray-200 dark:border-white/10 transition-colors"
                    >
                      {showPrivateKey ? (
                        <EyeOff className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                      ) : (
                        <Eye className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                      )}
                    </motion.button>
                    {showPrivateKey && (
                      <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => copyToClipboard(user.encryptedPrivateKey || '', 'privateKey')}
                        className="p-3 rounded-xl bg-red-500/20 hover:bg-red-500/30 border border-red-500/30 transition-colors"
                      >
                        {copied === 'privateKey' ? (
                          <Check className="w-5 h-5 text-green-400" />
                        ) : (
                          <Copy className="w-5 h-5 text-red-400" />
                        )}
                      </motion.button>
                    )}
                  </div>
                  <div className="text-xs text-red-500 dark:text-red-400 mt-2">
                    ⚠️ Never share your private key with anyone
                  </div>
                </div>
              </div>

              {/* Backup Options */}
              <div className="mt-6">
                <h4 className="font-medium text-gray-900 dark:text-white mb-3">Backup Options</h4>
                <div className="space-y-2">
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    className="w-full card p-3 hover:bg-gray-100 dark:hover:bg-white/8 transition-colors text-left border-gray-200 dark:border-white/10"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-medium text-gray-900 dark:text-white">Export Wallet</div>
                        <div className="text-sm text-gray-600 dark:text-gray-400">Download encrypted backup</div>
                      </div>
                      <ArrowRight className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                    </div>
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    className="w-full card p-3 hover:bg-gray-100 dark:hover:bg-white/8 transition-colors text-left border-gray-200 dark:border-white/10"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-medium text-gray-900 dark:text-white">Seed Phrase</div>
                        <div className="text-sm text-gray-600 dark:text-gray-400">View recovery phrase</div>
                      </div>
                      <ArrowRight className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                    </div>
                  </motion.button>
                </div>
              </div>
            </div>
          )}

          {/* Transaction History Preview */}
          <div className="border-t border-gray-200 dark:border-white/10 pt-6 mt-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-medium text-gray-900 dark:text-white">Recent Transactions</h3>
              <Link href="/wallet" className="text-[#0EA5E9] hover:text-[#3B82F6] text-sm font-medium">
                View All
              </Link>
            </div>
            <div className="text-center py-8 text-gray-500 dark:text-gray-400">
              <Wallet className="w-12 h-12 mx-auto mb-3 text-gray-400 dark:text-gray-600" />
              <div className="text-gray-900 dark:text-white mb-1">No transactions yet</div>
              <div className="text-sm text-gray-600 dark:text-gray-400">
                Your transaction history will appear here
              </div>
            </div>
          </div>
        </>
      )}
    </motion.div>
  );
}
