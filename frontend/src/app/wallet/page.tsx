'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import { motion } from 'framer-motion';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import CurrencySelector from '@/components/wallet/CurrencySelector';
import toast from 'react-hot-toast';
import {
  Wallet,
  Send,
  Download,
  Copy,
  QrCode,
  Eye,
  EyeOff,
  ArrowUpRight,
  ArrowDownLeft,
  Plus,
  Minus,
  ExternalLink,
  RefreshCw,
  TrendingUp,
  TrendingDown,
  ChevronDown,
  Check
} from 'lucide-react';
import { getAllPrices, formatPrice, formatChange, getChangeColor } from '@/lib/api/pricing';
import type { CryptoPrice } from '@/lib/api/pricing';
import walletService, { WalletBalanceData, WalletSecrets } from '@/lib/api/wallet';
import WalletSecretsModal from '@/components/wallet/WalletSecretsModal';
import { useAuth } from '@/contexts/AuthContext';

const SUPPORTED_NETWORKS = ['ethereum', 'polygon', 'bsc', 'sepolia'] as const;
type SupportedNetwork = (typeof SUPPORTED_NETWORKS)[number];
const DEFAULT_NETWORK: SupportedNetwork = SUPPORTED_NETWORKS[0];

export default function WalletPage() {
  const { isAuthenticated } = useAuth();
  const [balanceVisible, setBalanceVisible] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'transactions' | 'send' | 'receive'>('overview');
  const [prices, setPrices] = useState<Record<string, CryptoPrice>>({});
  const [isPriceLoading, setIsPriceLoading] = useState(false);
  const [selectedCurrency, setSelectedCurrency] = useState('usdt');
  const [showCurrencySelector, setShowCurrencySelector] = useState(false);
  const [walletData, setWalletData] = useState<WalletBalanceData | null>(null);
  const [allNetworksData, setAllNetworksData] = useState<Record<string, WalletBalanceData>>({});
  const [isWalletLoading, setIsWalletLoading] = useState(false);
  const [selectedNetwork, setSelectedNetwork] = useState<SupportedNetwork>(DEFAULT_NETWORK);
  const [walletSecrets, setWalletSecrets] = useState<WalletSecrets | null>(null);
  const [isSecretsModalOpen, setIsSecretsModalOpen] = useState(false);
  const [isGeneratingWallet, setIsGeneratingWallet] = useState(false);
  const [isRevealingSecrets, setIsRevealingSecrets] = useState(false);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [isLoadingTransactions, setIsLoadingTransactions] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [wallets, setWallets] = useState<any[]>([]);
  const [selectedWalletId, setSelectedWalletId] = useState<string | null>(null);
  const [isLoadingWallets, setIsLoadingWallets] = useState(false);
  const [showWalletSelector, setShowWalletSelector] = useState(false);

  const loadPrices = useCallback(async () => {
    try {
      setIsPriceLoading(true);
      const pricesData = await getAllPrices();
      setPrices(pricesData);
    } catch (error) {
      console.error('Error loading prices:', error);
    } finally {
      setIsPriceLoading(false);
    }
  }, []);

  const loadAllWallets = useCallback(async () => {
    try {
      setIsLoadingWallets(true);
      // Fetch both main wallet and mining wallets
      const [addressesResponse, miningWalletsResponse] = await Promise.all([
        walletService.getAddresses().catch(() => ({ success: false, data: null })),
        walletService.getAllWallets().catch(() => ({ success: false, data: null }))
      ]);

      const walletsList: any[] = [];
      
      // Add main wallet
      if (addressesResponse.success && addressesResponse.data?.mainWallet) {
        walletsList.push({
          id: 'main',
          label: 'Main Wallet',
          address: addressesResponse.data.mainWallet.address || '',
          is_primary: true,
          token_type: 'native',
          network: addressesResponse.data.mainWallet.network || 'ethereum',
          type: 'main'
        });
      } else {
        // Fallback main wallet
        walletsList.push({
          id: 'main',
          label: 'Main Wallet',
          address: '',
          is_primary: true,
          token_type: 'native',
          network: 'ethereum',
          type: 'main'
        });
      }

      // Add mining wallets
      if (miningWalletsResponse.success && miningWalletsResponse.data?.wallets) {
        const miningWallets = miningWalletsResponse.data.wallets.map((wallet: any) => ({
          id: wallet.id?.toString() || `mining_${wallet.wallet_number}`,
          label: wallet.label || `Wallet ${wallet.wallet_number}`,
          address: wallet.address || '',
          is_primary: wallet.is_primary || false,
          token_type: `mining_${wallet.wallet_number}`,
          network: wallet.network || 'ethereum',
          type: 'mining',
          wallet_number: wallet.wallet_number,
          mining_session: wallet.mining_session
        }));
        walletsList.push(...miningWallets);
      }

      setWallets(walletsList);
      
      // Set main wallet as default if no wallet is selected
      if (!selectedWalletId && walletsList.length > 0) {
        setSelectedWalletId(walletsList[0].id);
      }
    } catch (error: any) {
      console.error('Failed to load wallets:', error);
      // Still set main wallet as default
      setWallets([{
        id: 'main',
        label: 'Main Wallet',
        address: '',
        is_primary: true,
        token_type: 'native',
        network: 'ethereum',
        type: 'main'
      }]);
      if (!selectedWalletId) {
        setSelectedWalletId('main');
      }
    } finally {
      setIsLoadingWallets(false);
    }
  }, [selectedWalletId]);

  const refreshWalletBalance = useCallback(
    async (network: SupportedNetwork) => {
      try {
        setIsWalletLoading(true);
        const response = await walletService.getBalance(network);

        if (!response.success) {
          throw new Error('Failed to load wallet');
        }

        setWalletData(response.data);
        setAllNetworksData(prev => ({ ...prev, [network]: response.data }));

        if (response.data.newlyCreatedWallet) {
          setWalletSecrets(response.data.newlyCreatedWallet);
          setIsSecretsModalOpen(true);
          toast.success('New wallet generated. Secure your private key.');
        }
      } catch (error: any) {
        console.error('Failed to fetch wallet data:', error);
        const message = error?.response?.data?.message || error?.message || 'Failed to fetch wallet data';
        toast.error(message);
        setWalletData(null);
      } finally {
        setIsWalletLoading(false);
      }
    },
    []
  );

  // Load balances from all networks
  const loadAllNetworksBalances = useCallback(async () => {
    try {
      setIsWalletLoading(true);
      const networkPromises = SUPPORTED_NETWORKS.map(async (network) => {
        try {
          const response = await walletService.getBalance(network);
          if (response.success) {
            return { network, data: response.data };
          }
        } catch (error) {
          console.error(`Failed to load ${network} balance:`, error);
        }
        return null;
      });

      const results = await Promise.all(networkPromises);
      const networksData: Record<string, WalletBalanceData> = {};
      
      results.forEach((result) => {
        if (result) {
          networksData[result.network] = result.data;
        }
      });

      setAllNetworksData(networksData);
      
      // Set default network data
      if (networksData[selectedNetwork]) {
        setWalletData(networksData[selectedNetwork]);
      } else if (Object.keys(networksData).length > 0) {
        const firstNetwork = Object.keys(networksData)[0] as SupportedNetwork;
        setWalletData(networksData[firstNetwork]);
        setSelectedNetwork(firstNetwork);
      }
    } catch (error: any) {
      console.error('Failed to load all networks balances:', error);
      toast.error('Failed to load wallet balances');
    } finally {
      setIsWalletLoading(false);
    }
  }, [selectedNetwork]);

  useEffect(() => {
    loadPrices();
    const interval = setInterval(loadPrices, 60000);
    return () => clearInterval(interval);
  }, [loadPrices]);

  useEffect(() => {
    if (!isAuthenticated) return;
    loadAllWallets();
  }, [isAuthenticated, loadAllWallets]);

  useEffect(() => {
    if (!isAuthenticated) return;
    loadAllNetworksBalances();
  }, [isAuthenticated, loadAllNetworksBalances, selectedWalletId]);

  // Load transactions when transactions tab is active
  useEffect(() => {
    if (activeTab === 'transactions' && isAuthenticated) {
      loadTransactions();
    }
  }, [activeTab, isAuthenticated]);

  const loadTransactions = async () => {
    try {
      setIsLoadingTransactions(true);
      const response = await walletService.getTransactions(1, 20);
      if (response.success) {
        setTransactions(response.data.transactions || []);
      }
    } catch (error: any) {
      console.error('Failed to load transactions:', error);
      toast.error('Failed to load transaction history');
    } finally {
      setIsLoadingTransactions(false);
    }
  };

  const checkForDeposits = async () => {
    try {
      setIsLoadingTransactions(true);
      toast.loading('Checking for incoming deposits...', { id: 'check-deposits' });
      
      const response = await walletService.checkDeposits(selectedNetwork);
      
      if (response.success) {
        const { new: newCount, checked } = response.data;
        
        if (newCount > 0) {
          toast.success(`Found ${newCount} new deposit(s)!`, { id: 'check-deposits' });
          // Reload transactions to show the new deposits
          await loadTransactions();
          // Also refresh wallet balance
          await refreshWalletBalance(selectedNetwork);
        } else {
          toast.success(`Checked ${checked} transactions. No new deposits found.`, { id: 'check-deposits' });
        }
      } else {
        throw new Error('Failed to check for deposits');
      }
    } catch (error: any) {
      console.error('Failed to check for deposits:', error);
      const message = error?.response?.data?.message || error?.message || 'Failed to check for deposits';
      toast.error(message, { id: 'check-deposits' });
    } finally {
      setIsLoadingTransactions(false);
    }
  };

  const handleNetworkChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    const network = event.target.value as SupportedNetwork;
    setSelectedNetwork(network);
  };

  const handleRefresh = async () => {
    await Promise.all([refreshWalletBalance(selectedNetwork), loadPrices()]);
  };

  const copyAddress = useCallback(() => {
    if (!walletData?.walletAddress) return;
    navigator.clipboard.writeText(walletData.walletAddress);
    toast.success('Address copied to clipboard!');
  }, [walletData]);

  const handleGenerateWallet = async () => {
    try {
      setIsGeneratingWallet(true);
      const response = await walletService.generateWallet(selectedNetwork);
      if (!response.success) {
        throw new Error(response.message || 'Failed to generate wallet');
      }
      setWalletSecrets(response.data);
      setIsSecretsModalOpen(true);
      toast.success('Wallet generated successfully. Store your keys securely.');
      await refreshWalletBalance(selectedNetwork);
    } catch (error: any) {
      const message = error?.response?.data?.message || error?.message || 'Wallet generation failed';
      toast.error(message);
    } finally {
      setIsGeneratingWallet(false);
    }
  };

  const handleRevealWallet = () => {
    if (!walletData?.walletAddress) {
      toast.error('Wallet not found. Please generate a wallet first.');
      return;
    }
    setShowPasswordModal(true);
  };

  const confirmRevealSecrets = async () => {
    if (!passwordInput) {
      toast.error('Please enter your password');
      return;
    }

    try {
      setIsRevealingSecrets(true);
      const response = await walletService.revealSecrets({ password: passwordInput, network: selectedNetwork });
      if (!response.success) {
        throw new Error(response.message || 'Failed to reveal wallet secrets');
      }
      setWalletSecrets(response.data);
      setIsSecretsModalOpen(true);
      setShowPasswordModal(false);
      setPasswordInput('');
      toast.success('Wallet secrets unlocked');
    } catch (error: any) {
      const message = error?.response?.data?.message || error?.message || 'Unable to reveal wallet secrets';
      toast.error(message);
    } finally {
      setIsRevealingSecrets(false);
    }
  };

  // Internal balances (from walletData.balances)
  const internalAssetBalances = useMemo(() => {
    if (!walletData || !walletData.balances) return [] as Array<{ currency: string; balance: number; source: 'internal' }>;

    return Object.entries(walletData.balances).map(([currency, value]) => {
      const numericValue = typeof value === 'string' ? parseFloat(value) : Number(value ?? 0);
      return {
        currency,
        balance: Number.isFinite(numericValue) ? numericValue : 0,
        source: 'internal' as const,
      };
    });
  }, [walletData]);

  // Combined blockchain balances from all networks
  const combinedBlockchainBalances = useMemo(() => {
    const assetMap: Record<string, { 
      currency: string; 
      totalBalance: number; 
      networks: Array<{ network: string; balance: number }>;
      source: 'blockchain';
    }> = {};

    // Aggregate balances from all networks
    Object.entries(allNetworksData).forEach(([network, data]) => {
      if (!data?.blockchain) return;

    // Add native currency (ETH, MATIC, BNB)
      if (data.blockchain.native) {
        const balance = parseFloat(data.blockchain.native.balance || '0');
      if (balance > 0) {
          const symbol = data.blockchain.native.symbol || network.toUpperCase();
          const key = `blockchain_${symbol}`;
          
          if (!assetMap[key]) {
            assetMap[key] = {
              currency: symbol,
              totalBalance: 0,
              networks: [],
          source: 'blockchain',
            };
          }
          
          assetMap[key].totalBalance += balance;
          assetMap[key].networks.push({ network, balance });
      }
    }

    // Add USDT token
      if (data.blockchain.usdt) {
        const balance = parseFloat(data.blockchain.usdt.balance || '0');
      if (balance > 0) {
          const key = 'blockchain_USDT';
          
          if (!assetMap[key]) {
            assetMap[key] = {
          currency: 'USDT',
              totalBalance: 0,
              networks: [],
          source: 'blockchain',
            };
          }
          
          assetMap[key].totalBalance += balance;
          assetMap[key].networks.push({ network, balance });
        }
      }
    });

    return Object.values(assetMap);
  }, [allNetworksData]);

  // Legacy blockchain balances (for backward compatibility)
  const blockchainAssetBalances = useMemo(() => {
    return combinedBlockchainBalances.flatMap(asset => 
      asset.networks.map(net => ({
        currency: asset.currency,
        balance: net.balance,
        source: 'blockchain' as const,
        network: net.network,
      }))
    );
  }, [combinedBlockchainBalances]);

  // Combine all assets (internal + combined blockchain)
  const assetBalances = useMemo(() => {
    // Internal assets
    const internal = internalAssetBalances;
    
    // Combined blockchain assets (grouped by currency)
    const blockchain = combinedBlockchainBalances.map(asset => ({
      currency: asset.currency,
      balance: asset.totalBalance,
      source: 'blockchain' as const,
      networks: asset.networks,
    }));
    
    return [...internal, ...blockchain];
  }, [internalAssetBalances, combinedBlockchainBalances]);

  // Calculate USD values for all assets
  const topBalances = useMemo(() => {
    return assetBalances
      .map((item) => {
        const { currency, balance, source } = item;
        const networks = (item as any).networks || [];
        const network = (item as any).network;
        const priceKey = currency.toLowerCase();
        const price = prices[priceKey];
        const usdValue = price && !price.error ? balance * price.price : 0;
        return { currency, balance, price, usdValue, source, network, networks };
      })
      .filter(item => item.balance > 0) // Only show assets with balance
      .sort((a, b) => b.usdValue - a.usdValue);
  }, [assetBalances, prices]);

  // Total portfolio value (internal + blockchain)
  const totalPortfolioValue = useMemo(() => {
    return topBalances.reduce((sum, item) => sum + item.usdValue, 0);
  }, [topBalances]);

  const handleTabChange = (tab: 'overview' | 'transactions' | 'send' | 'receive') => {
    setActiveTab(tab);
  };

  const isLoading = isWalletLoading || isPriceLoading;
  const walletAddress = walletData?.walletAddress || walletData?.blockchain?.walletAddress || 'No wallet address yet';
  const internalBalance = walletData?.internal?.available ?? 0;
  const assetCount = topBalances.length;

  const handleCloseSecretsModal = () => {
    setIsSecretsModalOpen(false);
    setWalletSecrets(null);
  };

  const selectedWallet = wallets.find(w => w.id === selectedWalletId) || wallets[0];
  const getWalletLabel = (wallet: any) => {
    if (wallet.type === 'main') return 'Main Wallet';
    if (wallet.label) return wallet.label;
    if (wallet.token_type?.startsWith('mining_')) {
      const num = wallet.token_type.replace('mining_', '');
      return `Wallet ${num}`;
    }
    return 'Wallet';
  };

  return (
    <DashboardLayout>
      <div className="p-4 md:p-8">
        <div className="max-w-6xl mx-auto space-y-8">
          {/* Wallet Selector */}
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="card p-4"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Wallet className="w-5 h-5 text-[#0EA5E9]" />
                <span className="text-sm font-medium text-gray-400">Select Wallet</span>
              </div>
              <div className="relative">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setShowWalletSelector(!showWalletSelector)}
                  className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/10 hover:border-[#0EA5E9]/30 rounded-xl transition-all"
                >
                  <span className="text-white font-medium">
                    {selectedWallet ? getWalletLabel(selectedWallet) : 'Loading...'}
                  </span>
                  <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform ${showWalletSelector ? 'rotate-180' : ''}`} />
                </motion.button>

                {/* Wallet Dropdown */}
                {showWalletSelector && (
                  <>
                    <div
                      className="fixed inset-0 z-40"
                      onClick={() => setShowWalletSelector(false)}
                    />
                    <motion.div
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="absolute right-0 mt-2 w-64 card border border-white/10 z-50 max-h-96 overflow-y-auto"
                    >
                      <div className="p-2 space-y-1">
                        {isLoadingWallets ? (
                          <div className="p-4 text-center text-gray-400">
                            <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2" />
                            <p className="text-sm">Loading wallets...</p>
                          </div>
                        ) : wallets.length === 0 ? (
                          <div className="p-4 text-center text-gray-400">
                            <p className="text-sm">No wallets found</p>
                          </div>
                        ) : (
                          wallets.map((wallet) => (
                            <motion.button
                              key={wallet.id}
                              whileHover={{ scale: 1.02, x: 4 }}
                              whileTap={{ scale: 0.98 }}
                              onClick={() => {
                                setSelectedWalletId(wallet.id);
                                setShowWalletSelector(false);
                                // Reload balance for selected wallet
                                refreshWalletBalance(selectedNetwork);
                              }}
                              className={`w-full flex items-center justify-between p-3 rounded-lg transition-all ${
                                selectedWalletId === wallet.id
                                  ? 'bg-[#0EA5E9]/20 border border-[#0EA5E9]/30'
                                  : 'hover:bg-white/5 border border-transparent'
                              }`}
                            >
                              <div className="flex items-center gap-3">
                                <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                                  wallet.type === 'main'
                                    ? 'bg-gradient-to-br from-[#0EA5E9] to-[#3B82F6]'
                                    : 'bg-gradient-to-br from-green-500 to-emerald-600'
                                }`}>
                                  <Wallet className="w-5 h-5 text-white" />
                                </div>
                                <div className="text-left">
                                  <p className="text-white font-medium text-sm">
                                    {getWalletLabel(wallet)}
                                  </p>
                                  {wallet.address && (
                                    <p className="text-xs text-gray-400 font-mono truncate max-w-[150px]">
                                      {wallet.address.slice(0, 6)}...{wallet.address.slice(-4)}
                                    </p>
                                  )}
                                </div>
                              </div>
                              {selectedWalletId === wallet.id && (
                                <Check className="w-5 h-5 text-[#0EA5E9]" />
                              )}
                            </motion.button>
                          ))
                        )}
                      </div>
                    </motion.div>
                  </>
                )}
              </div>
            </div>
          </motion.div>

          {/* Header - Simplified with only Deposit and Withdraw */}
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <h1 className="text-3xl font-bold text-white mb-2">My Wallet</h1>
              <p className="text-secondary-300">Manage your digital assets with real-time pricing</p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <motion.a
                href="/wallet/deposit"
                whileHover={{ scale: 1.05, y: -2 }}
                whileTap={{ scale: 0.95 }}
                className="px-5 py-2.5 bg-gradient-to-r from-[#0EA5E9] to-[#3B82F6] hover:from-[#0EA5E9] hover:to-[#3B82F6] text-white rounded-xl transition-all duration-200 flex items-center font-semibold shadow-lg hover:shadow-[#0EA5E9]/50 relative overflow-hidden group"
              >
                <motion.div
                  whileHover={{ rotate: 360 }}
                  transition={{ duration: 0.5 }}
                  className="mr-2"
              >
                  <Download className="w-5 h-5" />
                </motion.div>
                Deposit
                <motion.div
                  className="absolute inset-0 bg-gradient-to-r from-white/0 to-white/20 opacity-0 group-hover:opacity-100 transition-opacity"
                  initial={false}
                />
              </motion.a>
              <motion.a
                href="/wallet/withdraw"
                whileHover={{ scale: 1.05, y: -2 }}
                whileTap={{ scale: 0.95 }}
                className="px-5 py-2.5 bg-gradient-to-r from-red-500 to-orange-500 hover:from-red-600 hover:to-orange-600 text-white rounded-xl transition-all duration-200 flex items-center font-semibold shadow-lg hover:shadow-red-500/50 relative overflow-hidden group"
              >
                <motion.div
                  whileHover={{ rotate: -360 }}
                  transition={{ duration: 0.5 }}
                  className="mr-2"
              >
                  <Send className="w-5 h-5" />
                </motion.div>
                Withdraw
                <motion.div
                  className="absolute inset-0 bg-gradient-to-r from-white/0 to-white/20 opacity-0 group-hover:opacity-100 transition-opacity"
                  initial={false}
                />
              </motion.a>
            </div>
          </div>

          {/* Total Portfolio Value */}
          <div className="card p-6 bg-gradient-to-br from-primary-500/20 to-primary-600/10 border-primary-500/30">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-white">Total Portfolio Value</h2>
              <button
                onClick={() => setBalanceVisible(!balanceVisible)}
                className="p-2 text-secondary-400 hover:text-white hover:bg-secondary-700/50 rounded-lg transition-all duration-200"
                aria-label="Toggle balance visibility"
              >
                {balanceVisible ? <Eye className="w-5 h-5" /> : <EyeOff className="w-5 h-5" />}
              </button>
            </div>
            <div className="mb-2">
              <p className="text-4xl font-bold text-white">
                {balanceVisible
                  ? `$${totalPortfolioValue.toLocaleString('en-US', {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}`
                  : '••••••••'}
              </p>
            </div>
            <div className="mt-4 flex items-center gap-4 text-sm flex-wrap">
              <div>
                <span className="text-secondary-400">Assets: </span>
                <span className="text-white font-medium">{assetCount}</span>
              </div>
              <div>
                <span className="text-secondary-400">Internal: </span>
                <span className="text-white font-medium">
                  {balanceVisible ? `$${internalBalance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '••••••'}
                </span>
              </div>
              {walletData?.blockchain && (
                <div>
                  <span className="text-secondary-400">Blockchain: </span>
                  <span className="text-primary-400 font-medium">
                    {balanceVisible 
                      ? `$${(
                          (parseFloat(walletData.blockchain.native?.balance || '0') * (prices[walletData.blockchain.native?.symbol?.toLowerCase() || 'eth']?.price || 0)) +
                          (parseFloat(walletData.blockchain.usdt?.balance || '0') * (prices.usdt?.price || 0))
                        ).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                      : '••••••'}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Asset Balances */}
          <div className="card p-6">
            <h2 className="text-xl font-semibold text-white mb-6">Your Assets</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {topBalances.length === 0 && (
                <div className="col-span-full text-center py-10 text-secondary-400">
                  No assets to display yet. Purchase a mining package or deposit to get started.
                </div>
              )}
              {topBalances.map((item) => {
                const { currency, balance, price, usdValue, source } = item;
                const networks = (item as any).networks || [];
                const network = (item as any).network;
                
                return (
                <div
                    key={`${currency}-${source}-${network || 'combined'}`}
                  className="p-4 bg-secondary-800/50 border border-secondary-700 rounded-lg hover:border-primary-500/50 transition-colors"
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center space-x-2">
                      {price && price.image ? (
                        <img src={price.image} alt={currency} className="w-8 h-8 rounded-full" />
                      ) : (
                        <div className="w-8 h-8 bg-gradient-to-br from-primary-500 to-primary-600 rounded-full flex items-center justify-center text-white text-xs font-bold">
                          {currency.substring(0, 2).toUpperCase()}
                        </div>
                      )}
                      <div>
                      <span className="text-white font-medium">{currency.toUpperCase()}</span>
                          {source === 'blockchain' && networks.length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-1">
                              {networks.map((net: { network: string; balance: number }) => (
                                <span
                                  key={net.network}
                                  className="text-xs text-primary-400 bg-primary-500/20 px-2 py-0.5 rounded"
                                  title={`${net.balance.toFixed(4)} on ${net.network.toUpperCase()}`}
                                >
                                  {net.network.toUpperCase()}
                                </span>
                              ))}
                            </div>
                          )}
                          {source === 'blockchain' && networks.length === 0 && network && (
                          <span className="ml-2 text-xs text-primary-400 bg-primary-500/20 px-2 py-0.5 rounded">
                              {network.toUpperCase()}
                          </span>
                        )}
                        {source === 'internal' && (
                          <span className="ml-2 text-xs text-secondary-400 bg-secondary-700/50 px-2 py-0.5 rounded">
                            INTERNAL
                          </span>
                        )}
                      </div>
                    </div>
                    {price && !price.error && price.change24h !== 0 && (
                      <div className="flex items-center space-x-1">
                        {price.change24h > 0 ? (
                          <TrendingUp className="w-3 h-3 text-success-400" />
                        ) : (
                          <TrendingDown className="w-3 h-3 text-red-400" />
                        )}
                        <span className={`text-xs ${getChangeColor(price.change24h)}`}>
                          {formatChange(price.change24h)}
                        </span>
                      </div>
                    )}
                  </div>

                    <div className="space-y-2">
                      {/* Balance */}
                      <div>
                    <p className="text-2xl font-bold text-white">
                          {balanceVisible ? balance.toFixed(4) : '••••••'} {currency.toUpperCase()}
                    </p>
                      </div>

                      {/* Price and Value */}
                      {price && !price.error ? (
                        <div className="space-y-1.5 pt-2 border-t border-white/10">
                          <div className="flex items-center justify-between">
                            <span className="text-xs text-gray-400">Price:</span>
                            <span className="text-sm font-semibold text-white">
                              ${formatPrice(price.price)}
                            </span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-xs text-gray-400">Total Value:</span>
                            <span className="text-base font-bold text-[#0EA5E9]">
                              {balanceVisible 
                                ? `$${usdValue.toLocaleString('en-US', {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                                  })}`
                                : '••••••'}
                            </span>
                          </div>
                          {price.change24h !== 0 && (
                            <div className="flex items-center justify-between pt-1">
                              <span className="text-xs text-gray-400">24h Change:</span>
                              <div className="flex items-center gap-1">
                                {price.change24h > 0 ? (
                                  <TrendingUp className="w-3 h-3 text-green-400" />
                                ) : (
                                  <TrendingDown className="w-3 h-3 text-red-400" />
                                )}
                                <span className={`text-xs font-medium ${getChangeColor(price.change24h)}`}>
                                  {formatChange(price.change24h)}
                                </span>
                              </div>
                            </div>
                          )}
                          <div className="flex items-center justify-between text-xs text-gray-500 pt-1">
                            <span>24h High: ${formatPrice(price.high24h)}</span>
                            <span>24h Low: ${formatPrice(price.low24h)}</span>
                          </div>
                        </div>
                      ) : (
                        <div className="pt-2 border-t border-white/10">
                          <p className="text-xs text-gray-500">Price data unavailable</p>
                        </div>
                      )}

                      {/* Network Breakdown */}
                      {source === 'blockchain' && networks.length > 0 && (
                        <div className="pt-2 border-t border-white/10">
                          <p className="text-xs text-gray-400 mb-1.5">Network Breakdown:</p>
                          <div className="space-y-1">
                            {networks.map((net: { network: string; balance: number }) => {
                              const networkPrice = prices[currency.toLowerCase()];
                              const networkValue = networkPrice && !networkPrice.error 
                                ? net.balance * networkPrice.price 
                                : 0;
                              return (
                                <div key={net.network} className="flex justify-between items-center text-xs">
                                  <span className="text-gray-400">{net.network.toUpperCase()}:</span>
                                  <div className="text-right">
                                    <span className="font-mono text-white">{net.balance.toFixed(4)}</span>
                                    {networkValue > 0 && (
                                      <span className="text-gray-500 ml-2">
                                        (${networkValue.toFixed(2)})
                                      </span>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                        </div>
                        </div>
                    )}
                  </div>
                </div>
                );
              })}
            </div>
          </div>

          {/* Tabs */}
          <div className="card p-6">
            <div className="flex space-x-1 mb-6 overflow-x-auto">
              {(['overview', 'transactions', 'send', 'receive'] as const).map((tab) => (
                <motion.button
                  key={tab}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => handleTabChange(tab)}
                  className={`px-5 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 whitespace-nowrap ${
                    activeTab === tab
                      ? 'bg-gradient-to-r from-[#0EA5E9] to-[#3B82F6] text-white shadow-lg shadow-[#0EA5E9]/30'
                      : 'text-gray-400 hover:text-white hover:bg-white/5 border border-transparent hover:border-white/10'
                  }`}
                >
                  {tab.charAt(0).toUpperCase() + tab.slice(1)}
                </motion.button>
              ))}
            </div>

            {/* Tab Content */}
            {activeTab === 'transactions' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-white">Recent Transactions</h3>
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={checkForDeposits}
                      disabled={isLoadingTransactions}
                      className="flex items-center px-3 py-1.5 text-sm text-primary-400 hover:text-primary-300 hover:bg-primary-500/10 rounded-lg transition-colors border border-primary-500/30 disabled:opacity-50"
                      title="Check for incoming blockchain deposits"
                    >
                      <ArrowDownLeft className="w-4 h-4 inline mr-2" />
                      Check Deposits
                    </button>
                    <button
                      onClick={loadTransactions}
                      disabled={isLoadingTransactions}
                      className="px-3 py-1.5 text-sm bg-secondary-700 hover:bg-secondary-600 rounded-lg text-white transition-colors disabled:opacity-50"
                    >
                      <RefreshCw className={`w-4 h-4 inline mr-2 ${isLoadingTransactions ? 'animate-spin' : ''}`} />
                      Refresh
                    </button>
                  </div>
                </div>
                {isLoadingTransactions ? (
                  <div className="text-center py-12">
                    <RefreshCw className="w-8 h-8 animate-spin text-primary-400 mx-auto mb-4" />
                    <p className="text-secondary-400">Loading transactions...</p>
                  </div>
                ) : transactions.length === 0 ? (
                  <div className="text-center py-12">
                    <p className="text-secondary-400">No transactions yet</p>
                    <p className="text-sm text-secondary-500 mt-2">Your transactions will appear here</p>
                  </div>
                ) : (
                  transactions.map((tx) => {
                    const txDate = new Date(tx.createdAt || tx.created_at);
                    const isCredit = tx.direction === 'credit' || tx.type === 'receive' || tx.type === 'mining' || tx.type === 'referral' || tx.type === 'admin_credit' || tx.type === 'blockchain_deposit';
                    const amount = typeof tx.amount === 'number' ? tx.amount : parseFloat(tx.amount?.toString() || '0');
                    
                    return (
                    <div
                        key={tx.id || tx._id}
                        className="flex items-center justify-between p-4 bg-secondary-800/50 rounded-lg hover:bg-secondary-800 transition-colors"
                    >
                        <div className="flex items-center space-x-3 flex-1">
                        <div
                          className={`w-10 h-10 rounded-full flex items-center justify-center ${
                              isCredit
                              ? 'bg-success-500/20 text-success-400'
                                : 'bg-red-500/20 text-red-400'
                          }`}
                        >
                            {isCredit ? <ArrowDownLeft className="w-5 h-5" /> : <ArrowUpRight className="w-5 h-5" />}
                          </div>
                          <div className="flex-1">
                            <p className="text-white font-medium capitalize">{tx.type?.replace('_', ' ') || 'Transaction'}</p>
                            <p className="text-sm text-secondary-400">
                              {tx.description || tx.metadata || 'No description'} • {txDate.toLocaleDateString()} {txDate.toLocaleTimeString()}
                            </p>
                            {tx.status && (
                              <span className={`inline-block mt-1 px-2 py-0.5 text-xs rounded ${
                                tx.status === 'completed' ? 'bg-green-500/20 text-green-400' :
                                tx.status === 'pending' ? 'bg-yellow-500/20 text-yellow-400' :
                                'bg-red-500/20 text-red-400'
                              }`}>
                                {tx.status}
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="text-right mr-4">
                          <p className={`font-bold text-lg ${isCredit ? 'text-success-400' : 'text-red-400'}`}>
                            {isCredit ? '+' : '-'}{amount.toFixed(2)} {tx.currency || 'USDT.z'}
                          </p>
                          {tx.balanceAfter !== undefined && (
                            <p className="text-xs text-secondary-400 mt-1">
                              Balance: {tx.balanceAfter.toFixed(2)}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}

          {activeTab === 'send' && (
            <div className="max-w-md">
              <h3 className="text-lg font-semibold text-white mb-6">Send Crypto</h3>
              <p className="text-sm text-secondary-400 mb-6">
                For internal transfers, use the <a href="/wallet/transfer" className="text-primary-400 hover:underline">Transfer</a> page.
                For blockchain transactions, use the <a href="/wallet/withdraw" className="text-primary-400 hover:underline">Withdraw</a> page.
              </p>
              <div className="bg-blue-500/10 border border-blue-500/30 rounded-xl p-4">
                <p className="text-sm text-blue-300">
                  💡 <strong>Tip:</strong> Internal transfers between users are instant and free. 
                  Blockchain withdrawals require network fees and admin approval.
                </p>
                </div>
            </div>
          )}

          {activeTab === 'receive' && (
            <div className="max-w-md mx-auto">
              <h3 className="text-lg font-semibold text-white mb-6">Receive Crypto</h3>
              <div className="text-center space-y-4">
                {walletAddress && walletAddress !== 'No wallet address yet' ? (
                  <>
                    <motion.div
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="w-48 h-48 bg-white rounded-xl mx-auto flex items-center justify-center p-4 shadow-lg"
                    >
                      <img
                        src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(walletAddress)}`}
                        alt="QR Code"
                        className="w-full h-full"
                      />
                    </motion.div>
                    <p className="text-gray-400 text-sm">Scan QR code to receive crypto</p>
                    <div className="card p-4">
                      <p className="text-sm text-gray-400 mb-2">Your Address:</p>
                  <p className="text-white font-mono text-sm break-all">{walletAddress}</p>
                </div>
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={copyAddress}
                      className="w-full px-6 py-3 bg-gradient-to-r from-[#0EA5E9] to-[#3B82F6] hover:from-[#0EA5E9] hover:to-[#3B82F6] text-white rounded-xl transition-all duration-200 flex items-center justify-center font-semibold shadow-lg hover:shadow-[#0EA5E9]/50"
                    >
                  <Copy className="w-5 h-5 mr-2" />
                  Copy Address
                    </motion.button>
                  </>
                ) : (
                  <div className="text-center py-12">
                    <Wallet className="w-16 h-16 text-gray-600 mx-auto mb-4" />
                    <p className="text-white mb-2">No wallet address available</p>
                    <p className="text-sm text-gray-400">
                      Please generate a wallet first to receive crypto
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'overview' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h3 className="text-lg font-semibold text-white mb-4">Quick Actions</h3>
                <div className="space-y-3">
                  <button
                    onClick={() => handleTabChange('send')}
                    className="w-full px-4 py-3 bg-gradient-to-r from-blue-500/10 to-blue-600/10 hover:from-blue-500/20 hover:to-blue-600/20 border border-blue-500/30 hover:border-blue-500 text-white rounded-lg transition-all duration-200 flex items-center font-medium shadow-md hover:shadow-blue-500/20"
                  >
                    <Send className="w-5 h-5 mr-3 text-blue-400" />
                    Send Crypto
                  </button>
                  <button
                    onClick={() => handleTabChange('receive')}
                    className="w-full px-4 py-3 bg-gradient-to-r from-green-500/10 to-green-600/10 hover:from-green-500/20 hover:to-green-600/20 border border-green-500/30 hover:border-green-500 text-white rounded-lg transition-all duration-200 flex items-center font-medium shadow-md hover:shadow-green-500/20"
                  >
                    <Download className="w-5 h-5 mr-3 text-green-400" />
                    Receive Crypto
                  </button>
                  <button
                    onClick={() => handleTabChange('transactions')}
                    className="w-full px-4 py-3 bg-gradient-to-r from-purple-500/10 to-purple-600/10 hover:from-purple-500/20 hover:to-purple-600/20 border border-purple-500/30 hover:border-purple-500 text-white rounded-lg transition-all duration-200 flex items-center font-medium shadow-md hover:shadow-purple-500/20"
                  >
                    <Wallet className="w-5 h-5 mr-3 text-purple-400" />
                    View Transactions
                  </button>
                </div>
              </div>
              <div>
                <h3 className="text-lg font-semibold text-white mb-4">Portfolio Summary</h3>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-secondary-300">Total Value:</span>
                    <span className="text-white font-medium">
                      ${totalPortfolioValue.toLocaleString('en-US', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-secondary-300">24h Change:</span>
                    <span className="text-success-400">+5.2%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-secondary-300">Assets:</span>
                    <span className="text-white">{assetCount} currencies</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-secondary-300">Supported:</span>
                    <span className="text-white">57+ currencies</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
      <WalletSecretsModal
        open={isSecretsModalOpen && !!walletSecrets}
        secrets={walletSecrets}
        onClose={handleCloseSecretsModal}
      />

      {/* Password Modal for Revealing Secrets */}
      {showPasswordModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-secondary-900/80 backdrop-blur">
          <div className="relative w-full max-w-md rounded-2xl bg-secondary-900 border border-secondary-700 shadow-2xl p-6">
            <h2 className="text-2xl font-bold text-white mb-4">Enter Password</h2>
            <p className="text-sm text-secondary-300 mb-6">
              Please enter your account password to reveal your wallet private key.
            </p>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-secondary-200 mb-2">
                  Password
                </label>
                <input
                  type="password"
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  onKeyPress={(e) => {
                    if (e.key === 'Enter') {
                      confirmRevealSecrets();
                    }
                  }}
                  className="w-full px-4 py-3 bg-secondary-800 border border-secondary-700 rounded-xl text-white placeholder-secondary-400 focus:outline-none focus:ring-2 focus:ring-primary-500/50"
                  placeholder="Enter your password"
                  autoFocus
                />
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => {
                    setShowPasswordModal(false);
                    setPasswordInput('');
                  }}
                  className="flex-1 py-3 bg-secondary-700 hover:bg-secondary-600 text-white font-medium rounded-xl transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={confirmRevealSecrets}
                  disabled={!passwordInput || isRevealingSecrets}
                  className="flex-1 py-3 bg-primary-500 hover:bg-primary-600 disabled:bg-secondary-700 disabled:cursor-not-allowed text-white font-medium rounded-xl transition-colors"
                >
                  {isRevealingSecrets ? 'Verifying...' : 'Confirm'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
    </DashboardLayout>
  );
}
