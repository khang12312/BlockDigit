'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { TrendingUp, TrendingDown, DollarSign, BarChart3, Volume2 } from 'lucide-react';
import { CoinPrice } from '@/lib/blockchain/alchemy';

interface CoinDetailsProps {
  coin: CoinPrice | null;
  className?: string;
}

export function CoinDetails({ coin, className = "" }: CoinDetailsProps) {
  const [priceHistory, setPriceHistory] = useState<number[]>([]);
  const [isAnimating, setIsAnimating] = useState(false);

  // Generate mock price history for chart
  useEffect(() => {
    if (coin) {
      const history = Array.from({ length: 24 }, (_, i) => {
        const variation = (Math.random() - 0.5) * 0.1;
        return coin.price * (1 + variation);
      });
      setPriceHistory(history);
      setIsAnimating(true);
      setTimeout(() => setIsAnimating(false), 1000);
    }
  }, [coin]);

  if (!coin) {
    return (
      <div className={`bg-gray-900/50 backdrop-blur-sm rounded-xl p-6 border border-gray-700 ${className}`}>
        <div className="text-center text-gray-400">
          <BarChart3 className="w-12 h-12 mx-auto mb-4 opacity-50" />
          <p>Select a coin to view details</p>
        </div>
      </div>
    );
  }

  const isPositive = coin.change24h > 0;
  const TrendIcon = isPositive ? TrendingUp : TrendingDown;
  const trendColor = isPositive ? 'text-green-400' : 'text-red-400';
  const bgGradient = isPositive 
    ? 'from-green-500/10 to-transparent' 
    : 'from-red-500/10 to-transparent';

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={coin.symbol}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -20 }}
        transition={{ duration: 0.5 }}
        className={`bg-gradient-to-br ${bgGradient} bg-gray-900/50 backdrop-blur-sm rounded-xl p-6 border border-gray-700 ${className}`}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-3">
            <div className={`w-12 h-12 rounded-full bg-gradient-to-br ${getCoinGradient(coin.symbol)} flex items-center justify-center text-white font-bold text-lg`}>
              {coin.symbol}
            </div>
            <div>
              <h3 className="text-xl font-bold text-white">{coin.symbol}</h3>
              <p className="text-gray-400 text-sm">{getCoinName(coin.symbol)}</p>
            </div>
          </div>
          <div className={`flex items-center space-x-2 ${trendColor}`}>
            <TrendIcon className="w-5 h-5" />
            <span className="font-semibold">
              {isPositive ? '+' : ''}{coin.change24h.toFixed(2)}%
            </span>
          </div>
        </div>

        {/* Price */}
        <motion.div
          animate={isAnimating ? { scale: [1, 1.05, 1] } : {}}
          transition={{ duration: 0.5 }}
          className="mb-6"
        >
          <div className="flex items-baseline space-x-2">
            <span className="text-3xl font-bold text-white">
              ${coin.price.toLocaleString()}
            </span>
            <span className="text-gray-400">USD</span>
          </div>
        </motion.div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-4 mb-6">
          <div className="bg-gray-800/50 rounded-lg p-4">
            <div className="flex items-center space-x-2 mb-2">
              <DollarSign className="w-4 h-4 text-blue-400" />
              <span className="text-gray-400 text-sm">Market Cap</span>
            </div>
            <span className="text-white font-semibold">
              ${formatLargeNumber(coin.marketCap)}
            </span>
          </div>

          <div className="bg-gray-800/50 rounded-lg p-4">
            <div className="flex items-center space-x-2 mb-2">
              <Volume2 className="w-4 h-4 text-purple-400" />
              <span className="text-gray-400 text-sm">24h Volume</span>
            </div>
            <span className="text-white font-semibold">
              ${formatLargeNumber(coin.volume24h)}
            </span>
          </div>
        </div>

        {/* Mini Chart */}
        <div className="mb-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">24h Price Chart</span>
            <span className="text-gray-400 text-xs">Last 24 hours</span>
          </div>
          <div className="h-20 flex items-end space-x-1">
            {priceHistory.map((price, index) => {
              const height = ((price - Math.min(...priceHistory)) / (Math.max(...priceHistory) - Math.min(...priceHistory))) * 100;
              return (
                <motion.div
                  key={index}
                  initial={{ height: 0 }}
                  animate={{ height: `${Math.max(height, 5)}%` }}
                  transition={{ delay: index * 0.05, duration: 0.3 }}
                  className={`flex-1 ${isPositive ? 'bg-green-400' : 'bg-red-400'} rounded-sm opacity-70 hover:opacity-100 transition-opacity`}
                />
              );
            })}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex space-x-3">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded-lg font-semibold transition-colors"
          >
            Buy {coin.symbol}
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="flex-1 bg-gray-700 hover:bg-gray-600 text-white py-2 px-4 rounded-lg font-semibold transition-colors"
          >
            Sell {coin.symbol}
          </motion.button>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}

function getCoinGradient(symbol: string): string {
  switch (symbol) {
    case 'BTC': return 'from-orange-500 to-yellow-500';
    case 'ETH': return 'from-blue-500 to-purple-500';
    case 'BNB': return 'from-yellow-400 to-orange-500';
    case 'ADA': return 'from-blue-600 to-indigo-600';
    case 'SOL': return 'from-purple-500 to-pink-500';
    default: return 'from-gray-500 to-gray-600';
  }
}

function getCoinName(symbol: string): string {
  switch (symbol) {
    case 'BTC': return 'Bitcoin';
    case 'ETH': return 'Ethereum';
    case 'BNB': return 'Binance Coin';
    case 'ADA': return 'Cardano';
    case 'SOL': return 'Solana';
    default: return symbol;
  }
}

function formatLargeNumber(num: number): string {
  if (num >= 1e12) return (num / 1e12).toFixed(2) + 'T';
  if (num >= 1e9) return (num / 1e9).toFixed(2) + 'B';
  if (num >= 1e6) return (num / 1e6).toFixed(2) + 'M';
  if (num >= 1e3) return (num / 1e3).toFixed(2) + 'K';
  return num.toString();
}
