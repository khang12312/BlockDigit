'use client';

import { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Search, TrendingUp, TrendingDown, Network, Check } from 'lucide-react';
import { getAllCoins, CoinInfo } from '@/lib/api/coinmarketcap';
import { formatPrice } from '@/lib/api/pricing';

interface CoinSelectorProps {
  selectedCoin: CoinInfo | null;
  onSelectCoin: (coin: CoinInfo) => void;
  selectedNetwork?: string;
  onSelectNetwork?: (network: string) => void;
}

const SUPPORTED_NETWORKS = [
  { name: 'Ethereum', symbol: 'ETH', id: 'ethereum', color: 'from-blue-500 to-blue-600' },
  { name: 'Polygon', symbol: 'MATIC', id: 'polygon', color: 'from-purple-500 to-purple-600' },
  { name: 'BSC', symbol: 'BNB', id: 'bsc', color: 'from-yellow-500 to-yellow-600' },
  { name: 'Sepolia', symbol: 'ETH', id: 'sepolia', color: 'from-gray-500 to-gray-600' },
];

export default function CoinSelector({
  selectedCoin,
  onSelectCoin,
  selectedNetwork,
  onSelectNetwork,
}: CoinSelectorProps) {
  const [coins, setCoins] = useState<CoinInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [showNetworkSelector, setShowNetworkSelector] = useState(false);
  const [showAllCoins, setShowAllCoins] = useState(false);

  useEffect(() => {
    loadCoins();
  }, []);

  const loadCoins = async () => {
    try {
      setLoading(true);
      const data = await getAllCoins(1, 100);
      setCoins(data);
    } catch (error) {
      console.error('Failed to load coins:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredCoins = useMemo(() => {
    if (!searchQuery.trim()) {
      // When no search query, show 5 coins initially, or all if "View More" is clicked
      if (showAllCoins) {
        return coins;
      }
      return coins.slice(0, 5);
    }
    // When searching, show all filtered results
    const query = searchQuery.toLowerCase().trim();
    return coins.filter(
      (coin) =>
        coin.name.toLowerCase().includes(query) ||
        coin.symbol.toLowerCase().includes(query)
    );
  }, [coins, searchQuery, showAllCoins]);

  // Reset showAllCoins when search query changes
  useEffect(() => {
    const trimmedQuery = searchQuery.trim();
    if (trimmedQuery) {
      setShowAllCoins(true);
    } else {
      setShowAllCoins(false);
    }
  }, [searchQuery]);

  return (
    <div className="space-y-4">
      {/* Network Selector */}
      {onSelectNetwork && (
        <div className="card p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-gray-900 dark:text-white font-semibold flex items-center gap-2">
              <Network className="w-4 h-4 text-[#0EA5E9]" />
              Select Network
            </h3>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
            {SUPPORTED_NETWORKS.map((network) => (
              <motion.button
                key={network.id}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => onSelectNetwork(network.id)}
                className={`p-3 rounded-xl border-2 transition-all ${
                  selectedNetwork === network.id
                    ? 'border-[#0EA5E9] bg-[#0EA5E9]/10 dark:bg-[#0EA5E9]/20'
                    : 'border-gray-200 dark:border-white/10 hover:border-[#0EA5E9]/30'
                }`}
              >
                <div className={`w-8 h-8 rounded-full bg-gradient-to-br ${network.color} mx-auto mb-2 flex items-center justify-center`}>
                  <span className="text-white text-xs font-bold">{network.symbol}</span>
                </div>
                <p className="text-gray-900 dark:text-white text-xs font-medium">{network.name}</p>
                {selectedNetwork === network.id && (
                  <Check className="w-4 h-4 text-[#0EA5E9] mx-auto mt-1" />
                )}
              </motion.button>
            ))}
          </div>
        </div>
      )}

      {/* Coin Selector */}
      <div className="card p-4">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-gray-900 dark:text-white font-semibold">Select Coin</h3>
          {selectedCoin && (
            <div className="flex items-center gap-2 px-3 py-1.5 bg-[#0EA5E9]/10 dark:bg-[#0EA5E9]/20 rounded-lg">
              <img
                src={selectedCoin.image}
                alt={selectedCoin.symbol}
                className="w-5 h-5 rounded-full"
              />
              <span className="text-gray-900 dark:text-white text-sm font-medium">
                {selectedCoin.symbol}
              </span>
            </div>
          )}
        </div>

        {/* Search */}
        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search coins..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:border-[#0EA5E9] transition-colors"
          />
        </div>

        {/* Coins List */}
        <div className="space-y-2">
          {loading ? (
            <div className="max-h-96 overflow-y-auto space-y-2">
              {[1, 2, 3, 4, 5].map((i) => (
                <div
                  key={i}
                  className="flex items-center gap-3 p-3 rounded-xl bg-gray-100/50 dark:bg-white/5 animate-pulse"
                >
                  <div className="w-10 h-10 rounded-full bg-gray-200 dark:bg-white/10"></div>
                  <div className="flex-1">
                    <div className="h-4 bg-gray-200 dark:bg-white/10 rounded w-24 mb-2"></div>
                    <div className="h-3 bg-gray-200 dark:bg-white/10 rounded w-32"></div>
                  </div>
                </div>
              ))}
            </div>
          ) : filteredCoins.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-600 dark:text-gray-400 text-sm">No coins found</p>
            </div>
          ) : (
            <>
              <div className={`${!showAllCoins && !searchQuery ? 'max-h-96' : 'max-h-96'} overflow-y-auto space-y-2`}>
                {filteredCoins.map((coin) => (
                  <motion.div
                    key={coin.id}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => onSelectCoin(coin)}
                    className={`flex items-center justify-between p-3 rounded-xl border-2 transition-all cursor-pointer ${
                      selectedCoin?.id === coin.id
                        ? 'border-[#0EA5E9] bg-[#0EA5E9]/10 dark:bg-[#0EA5E9]/20'
                        : 'border-gray-200 dark:border-white/5 hover:border-[#0EA5E9]/30 bg-gray-50/50 dark:bg-white/5'
                    }`}
                  >
                    <div className="flex items-center gap-3 flex-1">
                      <img
                        src={coin.image}
                        alt={coin.symbol}
                        className="w-10 h-10 rounded-full"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = '/placeholder-coin.png';
                        }}
                      />
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <h3 className="text-gray-900 dark:text-white font-semibold text-sm">
                            {coin.symbol}
                          </h3>
                          {coin.change24h > 0 ? (
                            <TrendingUp className="w-3 h-3 text-green-500" />
                          ) : (
                            <TrendingDown className="w-3 h-3 text-red-500" />
                          )}
                        </div>
                        <p className="text-gray-600 dark:text-gray-400 text-xs">{coin.name}</p>
                      </div>
                    </div>

                    <div className="text-right">
                      <p className="text-gray-900 dark:text-white font-semibold text-sm">
                        ${formatPrice(coin.price)}
                      </p>
                      <p
                        className={`text-xs font-medium ${
                          coin.change24h > 0
                            ? 'text-green-500 dark:text-green-400'
                            : 'text-red-500 dark:text-red-400'
                        }`}
                      >
                        {coin.change24h > 0 ? '+' : ''}
                        {coin.change24h.toFixed(2)}%
                      </p>
                    </div>

                    {selectedCoin?.id === coin.id && (
                      <Check className="w-5 h-5 text-[#0EA5E9] ml-2" />
                    )}
                  </motion.div>
                ))}
              </div>

              {/* View More Button - Only show when not searching and not showing all coins */}
              {!searchQuery.trim() && !showAllCoins && coins.length > 5 && filteredCoins.length === 5 && (
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setShowAllCoins(true)}
                  className="w-full py-3 mt-2 rounded-xl border-2 border-[#0EA5E9]/30 hover:border-[#0EA5E9] bg-[#0EA5E9]/10 dark:bg-[#0EA5E9]/20 hover:bg-[#0EA5E9]/20 dark:hover:bg-[#0EA5E9]/30 text-[#0EA5E9] dark:text-[#0EA5E9] font-semibold transition-all"
                >
                  View More ({coins.length - 5} more coins)
                </motion.button>
              )}

              {/* Show Less Button - Only show when showing all coins and not searching */}
              {!searchQuery.trim() && showAllCoins && coins.length > 5 && (
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setShowAllCoins(false)}
                  className="w-full py-3 mt-2 rounded-xl border-2 border-gray-200 dark:border-white/10 hover:border-gray-300 dark:hover:border-white/20 bg-gray-50/50 dark:bg-white/5 hover:bg-gray-100/50 dark:hover:bg-white/10 text-gray-700 dark:text-gray-300 font-semibold transition-all"
                >
                  Show Less
                </motion.button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

