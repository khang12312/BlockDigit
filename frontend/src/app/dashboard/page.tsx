'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { TrustWalletLayout } from '@/components/layout/TrustWalletLayout';
import { dashboardService } from '@/lib/api/dashboard';
import walletService, { WalletBalanceData } from '@/lib/api/wallet';
import { getAllPrices, formatPrice } from '@/lib/api/pricing';
import type { CryptoPrice } from '@/lib/api/pricing';
import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { 
  Send,
  Download,
  ArrowUpRight,
  ArrowDownRight,
  Eye,
  EyeOff,
  ChevronRight,
  ArrowLeftRight,
  Copy,
  ExternalLink,
  Wallet,
  Network,
  TrendingUp,
  TrendingDown
} from 'lucide-react';
import TrendingCoins from '@/components/coins/TrendingCoins';
import PopularCoins from '@/components/coins/PopularCoins';
import TopMovers from '@/components/coins/TopMovers';
import PopularTokens from '@/components/coins/PopularTokens';
import Top50CryptoList from '@/components/dashboard/Top50CryptoList';
import toast from 'react-hot-toast';

const SUPPORTED_NETWORKS = ['ethereum', 'polygon', 'bsc', 'sepolia'] as const;
type SupportedNetwork = (typeof SUPPORTED_NETWORKS)[number];

interface TokenAsset {
  symbol: string;
  name: string;
  balance: number;
  usdValue: number;
  change24h?: number;
  source?: 'internal' | 'blockchain';
  networks?: Array<{ network: string; balance: number }>;
}

export default function DashboardPage() {
  const [balanceVisible, setBalanceVisible] = useState(true);
  const [dashboardData, setDashboardData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [allNetworksData, setAllNetworksData] = useState<Record<string, WalletBalanceData>>({});
  const [walletData, setWalletData] = useState<WalletBalanceData | null>(null);
  const [prices, setPrices] = useState<Record<string, CryptoPrice>>({});
  const [isLoadingBalances, setIsLoadingBalances] = useState(false);
  const [walletAddresses, setWalletAddresses] = useState<Record<string, any>>({});
  const [expandedAsset, setExpandedAsset] = useState<string | null>(null);
  const { user, isLoading: authLoading } = useAuth();
  const router = useRouter();

  // Load prices
  const loadPrices = useCallback(async () => {
    try {
      const pricesData = await getAllPrices();
      setPrices(pricesData);
    } catch (error) {
      console.error('[Dashboard] Error loading prices:', error);
    }
  }, []);

  // Load wallet addresses
  const loadWalletAddresses = useCallback(async () => {
    try {
      const response = await walletService.getAddresses();
      if (response.success && response.data) {
        const addressesMap: Record<string, any> = {};
        
        // Map addresses by network
        if (Array.isArray(response.data)) {
          response.data.forEach((addr: any) => {
            const network = addr.network || 'ethereum';
            if (!addressesMap[network]) {
              addressesMap[network] = [];
            }
            addressesMap[network].push(addr);
          });
        }
        
        setWalletAddresses(addressesMap);
      }
    } catch (error) {
      // Silent error handling
    }
  }, []);

  // Load balances from all networks
  const loadAllNetworksBalances = useCallback(async () => {
    const userId = user?._id || (user as any)?.id;
    
    if (!userId) {
      return;
    }
    
    try {
      setIsLoadingBalances(true);
      
      const networkPromises = SUPPORTED_NETWORKS.map(async (network) => {
        try {
          const response = await walletService.getBalance(network);
          
          if (response.success) {
            return { network, data: response.data };
          }
        } catch (error: any) {
          // Error handling without console.log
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
      
      // Set default wallet data (use first available network or ethereum)
      if (networksData['ethereum']) {
        setWalletData(networksData['ethereum']);
      } else if (Object.keys(networksData).length > 0) {
        const firstNetwork = Object.keys(networksData)[0];
        setWalletData(networksData[firstNetwork]);
      }
    } catch (error: any) {
      // Error handling without console.log
    } finally {
      setIsLoadingBalances(false);
    }
  }, [user?._id || (user as any)?.id, user]);

  // Internal balances (from walletData.balances - same as wallet page)
  const internalAssetBalances = useMemo(() => {
    if (!walletData || !walletData.balances) {
      return [] as Array<{ currency: string; balance: number; source: 'internal' }>;
    }

    const internal = Object.entries(walletData.balances).map(([currency, value]) => {
      const numericValue = typeof value === 'string' ? parseFloat(value) : Number(value ?? 0);
      return {
        currency,
        balance: Number.isFinite(numericValue) ? numericValue : 0,
        source: 'internal' as const,
      };
    });
    
    return internal;
  }, [walletData]);

  // Combined blockchain balances from all networks (same as wallet page)
  const combinedBlockchainBalances = useMemo(() => {
    const assetMap: Record<string, { 
      currency: string; 
      totalBalance: number; 
      networks: Array<{ network: string; balance: number }>;
      source: 'blockchain';
    }> = {};

    // Aggregate balances from all networks
    Object.entries(allNetworksData).forEach(([network, data]) => {
      if (!data?.blockchain) {
        return;
      }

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

    const result = Object.values(assetMap);
    return result;
  }, [allNetworksData]);

  // Combine all assets (internal + combined blockchain) - same as wallet page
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

  // Calculate USD values for all assets (same as wallet page)
  const topBalances = useMemo(() => {
    const result = assetBalances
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
    
    return result;
  }, [assetBalances, prices]);

  // Calculate combined assets for display
  const combinedAssets = useMemo(() => {
    return topBalances.map((item) => {
      const { currency, balance, price, usdValue, source, networks } = item;
      const network = (item as any).network;
      
      // Get asset name
      let name = '';
      if (source === 'internal') {
        name = currency === 'usdt' || currency === 'usdtz' 
          ? 'Tether USD (Internal)' 
          : `${currency.toUpperCase()} (Internal)`;
      } else {
        name = currency === 'USDT' 
          ? 'Tether USD (Blockchain)'
          : `${currency} (Blockchain)`;
      }
      
      return {
        symbol: currency.toUpperCase(),
        name,
        balance,
        usdValue,
        change24h: price?.change24h,
        source,
        networks: networks || [],
      };
    });
  }, [topBalances]);

  // Calculate total portfolio value (same as wallet page)
  const totalPortfolioValue = useMemo(() => {
    const total = topBalances.reduce((sum, item) => sum + item.usdValue, 0);
    return total;
  }, [topBalances]);

  useEffect(() => {
    loadPrices();
    const interval = setInterval(loadPrices, 60000); // Refresh prices every minute
    return () => {
      clearInterval(interval);
    };
  }, [loadPrices]);

  useEffect(() => {
    const userId = user?._id || (user as any)?.id;
    
    // Wait for auth to finish loading and user to have ID
    if (!authLoading && userId) {
      loadAllNetworksBalances();
      loadWalletAddresses();
    }
  }, [loadAllNetworksBalances, loadWalletAddresses, user, authLoading]);

  useEffect(() => {
    const fetchDashboardData = async () => {
      const userId = user?._id || (user as any)?.id;
      
      if (!userId || authLoading) {
        setLoading(false);
        return;
      }
      
      try {
        const data = await dashboardService.getDashboardData(userId);
        setDashboardData(data);
      } catch (error) {
        // Error handling without console.log
      } finally {
        setLoading(false);
      }
    };

    if (!authLoading) {
    fetchDashboardData();
    }
  }, [user?._id || (user as any)?.id, authLoading]);

  return (
    <TrustWalletLayout 
      showBalance={true}
      balance={totalPortfolioValue}
      onBalanceToggle={() => setBalanceVisible(!balanceVisible)}
    >
      <div className="py-6 space-y-6 px-4">
        {/* Total Balance Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="card p-6"
        >
          <div className="text-center mb-6">
            <p className="text-gray-600 dark:text-gray-400 text-sm mb-2">Total Portfolio Value</p>
            {isLoadingBalances ? (
              <div className="flex items-center justify-center py-4">
                <div className="w-8 h-8 border-4 border-[#0EA5E9] border-t-transparent rounded-full animate-spin"></div>
              </div>
            ) : (
            <motion.h1
              key={balanceVisible ? 'visible' : 'hidden'}
                className="text-4xl font-bold text-gray-900 dark:text-white mb-1"
            >
              {balanceVisible 
                ? `$${totalPortfolioValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                : '••••••••'
              }
            </motion.h1>
            )}
            {balanceVisible && !isLoadingBalances && combinedAssets.length > 0 && (
              <div className="flex items-center justify-center gap-4 mt-3 text-xs text-gray-600 dark:text-gray-400">
                <span>
                  {combinedAssets.length} {combinedAssets.length === 1 ? 'Asset' : 'Assets'}
                </span>
                {combinedAssets.some(a => a.source === 'internal') && (
                  <span className="text-green-400">
                    Internal: ${combinedAssets
                      .filter(a => a.source === 'internal')
                      .reduce((sum, a) => sum + a.usdValue, 0)
                      .toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                )}
                {combinedAssets.some(a => a.source === 'blockchain') && (
                  <span className="text-[#0EA5E9]">
                    Blockchain: ${combinedAssets
                      .filter(a => a.source === 'blockchain')
                      .reduce((sum, a) => sum + a.usdValue, 0)
                      .toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                )}
            </div>
            )}
          </div>

          {/* Quick Actions */}
          <div className="flex gap-3">
            <motion.button
              whileHover={{ scale: 1.05, y: -2 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => router.push('/wallet/deposit')}
              className="flex-1 flex flex-col items-center justify-center p-5 rounded-xl card card-hover border-[#0EA5E9]/30 transition-all group relative overflow-hidden"
            >
              <motion.div
                whileHover={{ rotate: 360, scale: 1.1 }}
                transition={{ duration: 0.5 }}
                className="w-14 h-14 rounded-full bg-gradient-to-br from-[#0EA5E9] to-[#3B82F6] flex items-center justify-center mb-3 shadow-lg shadow-[#0EA5E9]/30 group-hover:shadow-[#0EA5E9]/50"
              >
                <Download className="w-7 h-7 text-white" />
              </motion.div>
              <span className="text-gray-900 dark:text-white text-sm font-semibold">Deposit</span>
              <span className="text-xs text-gray-600 dark:text-gray-400 mt-1">Receive funds</span>
              <motion.div
                className="absolute inset-0 bg-gradient-to-r from-[#0EA5E9]/0 to-[#0EA5E9]/10 opacity-0 group-hover:opacity-100 transition-opacity"
                initial={false}
              />
            </motion.button>
            
            <motion.button
              whileHover={{ scale: 1.05, y: -2 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => router.push('/swap')}
              className="flex-1 flex flex-col items-center justify-center p-5 rounded-xl card card-hover border-purple-500/30 transition-all group relative overflow-hidden"
            >
              <motion.div
                whileHover={{ rotate: 180, scale: 1.1 }}
                transition={{ duration: 0.5 }}
                className="w-14 h-14 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center mb-3 shadow-lg shadow-purple-500/30 group-hover:shadow-purple-500/50"
              >
                <ArrowLeftRight className="w-7 h-7 text-white" />
              </motion.div>
              <span className="text-gray-900 dark:text-white text-sm font-semibold">Swap</span>
              <span className="text-xs text-gray-600 dark:text-gray-400 mt-1">Exchange coins</span>
              <motion.div
                className="absolute inset-0 bg-gradient-to-r from-purple-500/0 to-purple-500/10 opacity-0 group-hover:opacity-100 transition-opacity"
                initial={false}
              />
            </motion.button>
            
            <motion.button
              whileHover={{ scale: 1.05, y: -2 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => router.push('/wallet/withdraw')}
              className="flex-1 flex flex-col items-center justify-center p-5 rounded-xl card card-hover border-red-500/30 transition-all group relative overflow-hidden"
            >
              <motion.div
                whileHover={{ rotate: -360, scale: 1.1 }}
                transition={{ duration: 0.5 }}
                className="w-14 h-14 rounded-full bg-gradient-to-br from-red-500 to-orange-500 flex items-center justify-center mb-3 shadow-lg shadow-red-500/30 group-hover:shadow-red-500/50"
              >
                <Send className="w-7 h-7 text-white" />
              </motion.div>
              <span className="text-gray-900 dark:text-white text-sm font-semibold">Withdraw</span>
              <span className="text-xs text-gray-600 dark:text-gray-400 mt-1">Send funds</span>
              <motion.div
                className="absolute inset-0 bg-gradient-to-r from-red-500/0 to-red-500/10 opacity-0 group-hover:opacity-100 transition-opacity"
                initial={false}
              />
            </motion.button>
          </div>
        </motion.div>

        {/* Assets Grid with Detailed Cards */}
        <div className="card p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Your Assets</h2>
            <button
              onClick={() => router.push('/wallet')}
              className="text-sm text-[#0EA5E9] hover:text-[#3B82F6] transition-colors"
            >
              View All
            </button>
          </div>

            {isLoadingBalances ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="p-4 bg-gray-100/50 dark:bg-white/5 border border-gray-200 dark:border-white/5 rounded-lg animate-pulse">
                  <div className="w-8 h-8 rounded-full bg-gray-200 dark:bg-white/10 mb-3"></div>
                  <div className="h-4 bg-gray-200 dark:bg-white/10 rounded w-20 mb-2"></div>
                  <div className="h-6 bg-gray-200 dark:bg-white/10 rounded w-32 mb-4"></div>
                  <div className="space-y-2 pt-2 border-t border-gray-200 dark:border-white/10">
                    <div className="h-3 bg-gray-200 dark:bg-white/10 rounded w-24"></div>
                    <div className="h-3 bg-gray-200 dark:bg-white/10 rounded w-32"></div>
                  </div>
                </div>
              ))}
            </div>
            ) : combinedAssets.length === 0 ? (
            <div className="text-center py-12">
                <p className="text-gray-600 dark:text-gray-400 text-sm">No assets found</p>
                <p className="text-gray-500 dark:text-gray-500 text-xs mt-1">Deposit funds to get started</p>
              </div>
            ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {combinedAssets.map((token, index) => {
                const assetKey = `${token.symbol}-${token.source}`;
                const priceKey = token.symbol.toLowerCase();
                const priceData = prices[priceKey];
                const coinImage = priceData?.image || `https://coin-images.coingecko.com/coins/images/${priceData?.symbol === 'BTC' ? '1' : priceData?.symbol === 'USDT' ? '325' : '1'}/large/${priceData?.symbol === 'BTC' ? 'bitcoin' : priceData?.symbol === 'USDT' ? 'tether' : 'bitcoin'}.png?1696501661`;
                
                // Get network details for this asset
                const networkDetails: Array<{
                  network: string;
                  balance: number;
                  address: string | null;
                  symbol: string;
                }> = [];

                if (token.source === 'internal') {
                  networkDetails.push({
                    network: 'Internal',
                    balance: token.balance,
                    address: null,
                    symbol: token.symbol
                  });
                } else if (token.networks && token.networks.length > 0) {
                  token.networks.forEach((net: { network: string; balance: number }) => {
                    const networkData = allNetworksData[net.network];
                    const address = networkData?.walletAddress || networkData?.address || null;
                    const nativeSymbol = networkData?.blockchain?.native?.symbol || net.network.toUpperCase();
                    
                    networkDetails.push({
                      network: net.network.charAt(0).toUpperCase() + net.network.slice(1),
                      balance: net.balance,
                      address: address,
                      symbol: token.symbol === nativeSymbol ? nativeSymbol : token.symbol
                    });
                  });
                }

                const change24h = priceData?.change24h || token.change24h || 0;
                const high24h = priceData?.high24h || 0;
                const low24h = priceData?.low24h || 0;
                const currentPrice = priceData?.price || 0;

                return (
              <motion.div
                    key={assetKey}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className="p-4 bg-gray-50/50 dark:bg-white/5 border border-gray-200 dark:border-white/5 rounded-lg hover:border-[#0EA5E9]/50 dark:hover:border-[#0EA5E9]/50 transition-colors"
                  >
                    {/* Header with Coin Info and 24h Change */}
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center space-x-2">
                        <img 
                          src={coinImage} 
                          alt={token.symbol} 
                          className="w-8 h-8 rounded-full"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = '/placeholder-coin.png';
                          }}
                        />
                        <div>
                          <span className="text-gray-900 dark:text-white font-medium block">{token.symbol}</span>
                          <div className="flex flex-wrap gap-1 mt-1">
                            {networkDetails.map((net, idx) => (
                              <span 
                                key={idx}
                                className="text-xs text-[#0EA5E9] dark:text-[#0EA5E9] bg-[#0EA5E9]/20 px-2 py-0.5 rounded"
                                title={`${net.balance.toFixed(4)} on ${net.network}`}
                              >
                                {net.network === 'Bsc' ? 'BSC' : net.network}
                    </span>
                            ))}
                        {token.source === 'internal' && (
                              <span className="text-xs text-gray-500 dark:text-gray-400 bg-gray-200 dark:bg-white/10 px-2 py-0.5 rounded">
                            Internal
                          </span>
                        )}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center space-x-1">
                        {change24h !== 0 && (
                          <>
                            {change24h > 0 ? (
                              <TrendingUp className="w-3 h-3 text-green-500 dark:text-green-400" />
                            ) : (
                              <TrendingDown className="w-3 h-3 text-red-500 dark:text-red-400" />
                            )}
                            <span className={`text-xs ${change24h > 0 ? 'text-green-500 dark:text-green-400' : 'text-red-500 dark:text-red-400'}`}>
                              {change24h > 0 ? '+' : ''}{change24h.toFixed(2)}%
                            </span>
                          </>
                        )}
                  </div>
                </div>

                {/* Balance */}
                    <div className="space-y-2">
                      <div>
                        <p className="text-2xl font-bold text-gray-900 dark:text-white">
                          {balanceVisible 
                            ? `${token.balance.toFixed(4)} ${token.symbol}`
                            : '•••••• ' + token.symbol
                          }
                        </p>
                      </div>

                      {/* Price Details */}
                      <div className="space-y-1.5 pt-2 border-t border-gray-200 dark:border-white/10">
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-gray-500 dark:text-gray-400">Price:</span>
                          <span className="text-sm font-semibold text-gray-900 dark:text-white">
                            {currentPrice > 0 ? `$${currentPrice.toLocaleString('en-US', { minimumFractionDigits: 6, maximumFractionDigits: 6 })}` : 'N/A'}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-gray-500 dark:text-gray-400">Total Value:</span>
                          <span className="text-base font-bold text-[#0EA5E9]">
                    {balanceVisible 
                      ? `$${token.usdValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                      : '••••••'
                    }
                          </span>
                        </div>
                        {change24h !== 0 && (
                          <div className="flex items-center justify-between pt-1">
                            <span className="text-xs text-gray-500 dark:text-gray-400">24h Change:</span>
                            <div className="flex items-center gap-1">
                              {change24h > 0 ? (
                                <TrendingUp className="w-3 h-3 text-green-500 dark:text-green-400" />
                              ) : (
                                <TrendingDown className="w-3 h-3 text-red-500 dark:text-red-400" />
                              )}
                              <span className={`text-xs font-medium ${change24h > 0 ? 'text-green-500 dark:text-green-400' : 'text-red-500 dark:text-red-400'}`}>
                                {change24h > 0 ? '+' : ''}{change24h.toFixed(2)}%
                              </span>
                            </div>
                          </div>
                        )}
                        {(high24h > 0 || low24h > 0) && (
                          <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400 pt-1">
                            <span>24h High: ${high24h.toFixed(6)}</span>
                            <span>24h Low: ${low24h.toFixed(6)}</span>
                          </div>
                    )}
                </div>

                      {/* Network Breakdown */}
                      {networkDetails.length > 0 && (
                        <div className="pt-2 border-t border-gray-200 dark:border-white/10">
                          <p className="text-xs text-gray-500 dark:text-gray-400 mb-1.5">Network Breakdown:</p>
                          <div className="space-y-1">
                            {networkDetails.map((net, netIdx) => {
                              const networkPrice = prices[net.symbol.toLowerCase()];
                              const networkUsdValue = networkPrice && !networkPrice.error 
                                ? net.balance * networkPrice.price 
                                : 0;

                              return (
                                <div key={netIdx} className="flex justify-between items-center text-xs">
                                  <span className="text-gray-500 dark:text-gray-400 capitalize">
                                    {net.network === 'Bsc' ? 'BSC' : net.network}:
                                  </span>
                                  <div className="text-right">
                                    <span className="font-mono text-gray-900 dark:text-white">
                                      {net.balance.toFixed(4)}
                                    </span>
                                    {networkUsdValue > 0 && (
                                      <span className="text-gray-500 dark:text-gray-400 ml-2">
                                        (${networkUsdValue.toFixed(2)})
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
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>

        {/* Transaction History */}
        <div className="card p-4">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-gray-900 dark:text-white font-semibold text-lg">Recent Activity</h2>
            <button 
              onClick={() => router.push('/wallet')}
              className="text-gray-600 dark:text-gray-400 hover:text-[#0EA5E9] text-sm transition-colors"
            >
              View All
            </button>
          </div>

          <div className="space-y-3">
            {loading ? (
              [1, 2, 3].map((i) => (
                <div key={i} className="flex items-center gap-3 p-3 rounded-xl bg-gray-100/50 dark:bg-white/5 animate-pulse">
                  <div className="w-10 h-10 rounded-full bg-gray-200 dark:bg-white/10"></div>
                  <div className="flex-1">
                    <div className="h-4 bg-gray-200 dark:bg-white/10 rounded w-24 mb-2"></div>
                    <div className="h-3 bg-gray-200 dark:bg-white/10 rounded w-32"></div>
                  </div>
                  <div className="h-4 bg-gray-200 dark:bg-white/10 rounded w-16"></div>
                </div>
              ))
            ) : (dashboardData?.recentTransactions || []).slice(0, 5).length > 0 ? (
              (dashboardData.recentTransactions || []).slice(0, 5).map((tx: any, index: number) => {
                const isCredit = tx.direction === 'credit' || tx.type === 'receive';
                return (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 }}
                    className="flex items-center gap-3 p-3 rounded-xl bg-gray-50/50 dark:bg-white/5 border border-gray-200 dark:border-white/5 hover:border-gray-300 dark:hover:border-white/10 transition-all"
                  >
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                      isCredit ? 'bg-green-100 dark:bg-green-500/20' : 'bg-red-100 dark:bg-red-500/20'
                    }`}>
                      {isCredit ? (
                        <ArrowDownRight className="w-5 h-5 text-green-600 dark:text-green-400" />
                      ) : (
                        <ArrowUpRight className="w-5 h-5 text-red-600 dark:text-red-400" />
                      )}
                    </div>
                    <div className="flex-1">
                      <p className="text-gray-900 dark:text-white font-medium text-sm capitalize">
                        {tx.type?.replace('_', ' ') || 'Transaction'}
                      </p>
                      <p className="text-gray-600 dark:text-gray-400 text-xs">
                        {new Date(tx.createdAt || tx.created_at || Date.now()).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className={`font-semibold text-sm ${isCredit ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                        {isCredit ? '+' : '-'}${(tx.amount || 0).toFixed(2)}
                      </p>
                    </div>
                  </motion.div>
                );
              })
            ) : (
              <div className="text-center py-8">
                <p className="text-gray-600 dark:text-gray-400 text-sm">No recent transactions</p>
              </div>
            )}
          </div>
        </div>

        {/* Top Movers */}
        <TopMovers />

        {/* Popular Tokens */}
        <PopularTokens />

        {/* Trending Coins */}
        <TrendingCoins />

        {/* Popular Coins */}
        <PopularCoins />

        {/* All Cryptocurrencies */}
        <Top50CryptoList />
      </div>
    </TrustWalletLayout>
  );
}
