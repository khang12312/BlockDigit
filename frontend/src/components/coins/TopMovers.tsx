'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { TrendingUp, TrendingDown, ExternalLink } from 'lucide-react';
import { getAllCoins, CoinInfo } from '@/lib/api/coinmarketcap';
import { formatPrice } from '@/lib/api/pricing';
import CoinInfoModal from './CoinInfoModal';

export default function TopMovers() {
  const [coins, setCoins] = useState<CoinInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCoin, setSelectedCoin] = useState<CoinInfo | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [showAllCoins, setShowAllCoins] = useState(false);

  useEffect(() => {
    loadTopMovers();
  }, []);

  const loadTopMovers = async () => {
    try {
      setLoading(true);
      const data = await getAllCoins(1, 100);
      // Sort by absolute 24h change (biggest movers)
      const sorted = data.sort((a, b) => Math.abs(b.change24h) - Math.abs(a.change24h));
      setCoins(sorted.slice(0, 10));
    } catch (error) {
      console.error('Failed to load top movers:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCoinClick = (coin: CoinInfo) => {
    setSelectedCoin(coin);
    setIsModalOpen(true);
  };

  if (loading) {
    return (
      <div className="card p-6">
        <h2 className="text-gray-900 dark:text-white font-semibold text-lg mb-4">Top Movers</h2>
        <div className="space-y-3">
          {[1, 2, 3, 4, 5].map((i) => (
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
            <TrendingUp className="w-5 h-5 text-[#0EA5E9]" />
            <h2 className="text-gray-900 dark:text-white font-semibold text-lg">Top Movers</h2>
          </div>
          <button
            onClick={loadTopMovers}
            className="text-xs text-gray-600 dark:text-gray-400 hover:text-[#0EA5E9] transition-colors"
          >
            Refresh
          </button>
        </div>

        <div className="space-y-2">
          {(showAllCoins ? coins : coins.slice(0, 5)).map((coin, index) => (
            <motion.div
              key={coin.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.05 }}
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
                  <div className={`absolute -top-1 -right-1 w-4 h-4 rounded-full flex items-center justify-center ${
                    coin.change24h > 0 ? 'bg-green-500' : 'bg-red-500'
                  }`}>
                    <span className="text-white text-xs font-bold">#{coin.rank}</span>
                  </div>
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="text-gray-900 dark:text-white font-semibold text-sm">{coin.symbol}</h3>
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
            {showAllCoins ? 'Show Less' : `View More (${coins.length - 5} more coins)`}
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

