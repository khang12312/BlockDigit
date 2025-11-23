'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Star, TrendingUp, TrendingDown, ExternalLink } from 'lucide-react';
import { getAllCoins, CoinInfo } from '@/lib/api/coinmarketcap';
import { formatPrice } from '@/lib/api/pricing';
import CoinInfoModal from './CoinInfoModal';

type TokenTab = 'top' | 'bnb' | 'eth';

export default function PopularTokens() {
  const [coins, setCoins] = useState<CoinInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTab, setSelectedTab] = useState<TokenTab>('top');
  const [selectedCoin, setSelectedCoin] = useState<CoinInfo | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [showAllCoins, setShowAllCoins] = useState(false);

  useEffect(() => {
    loadTokens();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedTab]);

  const loadTokens = async () => {
    try {
      setLoading(true);
      const data = await getAllCoins(1, 200);
      
      let filtered: CoinInfo[] = [];
      
      if (selectedTab === 'top') {
        // Top tokens by market cap
        filtered = data.sort((a, b) => a.rank - b.rank).slice(0, 20);
      } else if (selectedTab === 'bnb') {
        // BNB chain tokens - common BSC tokens
        const bscTokens = ['BNB', 'CAKE', 'BUSD', 'USDT', 'USDC', 'BTCB', 'ETH', 'ADA', 'DOT', 'LINK', 'XRP', 'DOGE', 'SHIB', 'MATIC', 'AVAX', 'SOL', 'UNI', 'AAVE', 'SUSHI', 'PancakeSwap'];
        filtered = data
          .filter(coin => {
            const symbol = coin.symbol.toUpperCase();
            return bscTokens.includes(symbol) || 
                   coin.networks?.some(n => n.toLowerCase().includes('bsc') || n.toLowerCase().includes('bnb') || n.toLowerCase().includes('binance'));
          })
          .sort((a, b) => a.rank - b.rank)
          .slice(0, 20);
      } else if (selectedTab === 'eth') {
        // Ethereum tokens - common ERC-20 tokens
        const ethTokens = ['ETH', 'USDT', 'USDC', 'WBTC', 'DAI', 'UNI', 'LINK', 'AAVE', 'MKR', 'SNX', 'COMP', 'YFI', 'SUSHI', 'CRV', '1INCH', 'BAL', 'BAND', 'BAT', 'ZRX', 'ENJ'];
        filtered = data
          .filter(coin => {
            const symbol = coin.symbol.toUpperCase();
            return ethTokens.includes(symbol) || 
                   coin.networks?.some(n => n.toLowerCase().includes('ethereum') || n.toLowerCase().includes('eth'));
          })
          .sort((a, b) => a.rank - b.rank)
          .slice(0, 20);
      }
      
      setCoins(filtered);
      setShowAllCoins(false);
    } catch (error) {
      console.error('Failed to load tokens:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCoinClick = (coin: CoinInfo) => {
    setSelectedCoin(coin);
    setIsModalOpen(true);
  };

  const tabs: { id: TokenTab; label: string }[] = [
    { id: 'top', label: 'Top' },
    { id: 'bnb', label: 'BNB' },
    { id: 'eth', label: 'ETH' },
  ];

  if (loading) {
    return (
      <div className="card p-6">
        <h2 className="text-gray-900 dark:text-white font-semibold text-lg mb-4">Popular Tokens</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="flex items-center gap-3 p-3 rounded-xl bg-gray-100/50 dark:bg-white/5 animate-pulse">
              <div className="w-10 h-10 rounded-full bg-gray-200 dark:bg-white/10"></div>
              <div className="flex-1">
                <div className="h-4 bg-gray-200 dark:bg-white/10 rounded w-24 mb-2"></div>
                <div className="h-3 bg-gray-200 dark:bg-white/10 rounded w-32"></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="card p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Star className="w-5 h-5 text-yellow-500" />
            <h2 className="text-gray-900 dark:text-white font-semibold text-lg">Popular Tokens</h2>
          </div>
          <button
            onClick={loadTokens}
            className="text-xs text-gray-600 dark:text-gray-400 hover:text-[#0EA5E9] transition-colors"
          >
            Refresh
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-4 border-b border-gray-200 dark:border-white/10">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setSelectedTab(tab.id)}
              className={`px-4 py-2 text-sm font-semibold transition-all relative ${
                selectedTab === tab.id
                  ? 'text-[#0EA5E9]'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              {tab.label}
              {selectedTab === tab.id && (
                <motion.div
                  layoutId="activeTab"
                  className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#0EA5E9]"
                />
              )}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {(showAllCoins ? coins : coins.slice(0, 5)).map((coin, index) => (
            <motion.div
              key={coin.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.03 }}
              onClick={() => handleCoinClick(coin)}
              className="flex items-center justify-between p-3 rounded-xl bg-gray-50/50 dark:bg-white/5 border border-gray-200 dark:border-white/5 hover:border-[#0EA5E9]/30 dark:hover:border-[#0EA5E9]/30 transition-all cursor-pointer group"
            >
              <div className="flex items-center gap-3 flex-1">
                <div className="relative">
                  <img
                    src={coin.image}
                    alt={coin.symbol}
                    className="w-10 h-10 rounded-full"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = '/placeholder-coin.png';
                    }}
                  />
                  {coin.rank <= 10 && (
                    <div className="absolute -top-1 -right-1 w-4 h-4 bg-yellow-500 rounded-full flex items-center justify-center">
                      <Star className="w-2.5 h-2.5 text-white fill-white" />
                    </div>
                  )}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="text-gray-900 dark:text-white font-semibold text-sm">{coin.symbol}</h3>
                    <span className="text-xs text-gray-500 dark:text-gray-500">#{coin.rank}</span>
                  </div>
                  <p className="text-gray-600 dark:text-gray-400 text-xs truncate">{coin.name}</p>
                </div>
              </div>

              <div className="text-right">
                <p className="text-gray-900 dark:text-white font-semibold text-sm">
                  ${formatPrice(coin.price)}
                </p>
                <div className="flex items-center gap-1 justify-end">
                  {coin.change24h > 0 ? (
                    <TrendingUp className="w-3 h-3 text-green-500" />
                  ) : (
                    <TrendingDown className="w-3 h-3 text-red-500" />
                  )}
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
              </div>

              <ExternalLink className="w-4 h-4 text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity ml-2" />
            </motion.div>
          ))}
        </div>

        {/* View More / Show Less Button */}
        {coins.length > 5 && (
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setShowAllCoins(!showAllCoins)}
            className={`w-full py-3 mt-4 rounded-xl border-2 transition-all font-semibold ${
              showAllCoins
                ? 'border-gray-200 dark:border-white/10 hover:border-gray-300 dark:hover:border-white/20 bg-gray-50/50 dark:bg-white/5 hover:bg-gray-100/50 dark:hover:bg-white/10 text-gray-700 dark:text-gray-300'
                : 'border-[#0EA5E9]/30 hover:border-[#0EA5E9] bg-[#0EA5E9]/10 dark:bg-[#0EA5E9]/20 hover:bg-[#0EA5E9]/20 dark:hover:bg-[#0EA5E9]/30 text-[#0EA5E9] dark:text-[#0EA5E9]'
            }`}
          >
            {showAllCoins ? 'Show Less' : `View More (${coins.length - 5} more tokens)`}
          </motion.button>
        )}
      </div>

      {selectedCoin && (
        <CoinInfoModal
          coin={selectedCoin}
          isOpen={isModalOpen}
          onClose={() => {
            setIsModalOpen(false);
            setSelectedCoin(null);
          }}
        />
      )}
    </>
  );
}

