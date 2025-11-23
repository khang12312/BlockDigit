'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { X, TrendingUp, TrendingDown, DollarSign, BarChart3, Network, ExternalLink } from 'lucide-react';
import { CoinInfo } from '@/lib/api/coinmarketcap';
import { formatPrice } from '@/lib/api/pricing';
import Image from 'next/image';

interface CoinInfoModalProps {
  coin: CoinInfo;
  isOpen: boolean;
  onClose: () => void;
}

const SUPPORTED_NETWORKS = [
  { name: 'Ethereum', symbol: 'ETH', id: 'ethereum' },
  { name: 'Polygon', symbol: 'MATIC', id: 'polygon' },
  { name: 'BSC', symbol: 'BNB', id: 'bsc' },
  { name: 'Sepolia', symbol: 'ETH', id: 'sepolia' },
];

export default function CoinInfoModal({ coin, isOpen, onClose }: CoinInfoModalProps) {
  if (!isOpen) return null;

  const formatMarketCap = (value: number) => {
    if (value >= 1e12) return `$${(value / 1e12).toFixed(2)}T`;
    if (value >= 1e9) return `$${(value / 1e9).toFixed(2)}B`;
    if (value >= 1e6) return `$${(value / 1e6).toFixed(2)}M`;
    return `$${value.toLocaleString()}`;
  };

  const formatVolume = (value: number) => {
    if (value >= 1e9) return `$${(value / 1e9).toFixed(2)}B`;
    if (value >= 1e6) return `$${(value / 1e6).toFixed(2)}M`;
    return `$${value.toLocaleString()}`;
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/50 dark:bg-black/70 backdrop-blur-sm z-50"
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            transition={{ type: 'spring', duration: 0.3 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-white dark:bg-[#1a1f2e] rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto border border-gray-200 dark:border-white/10">
              {/* Header with Block Digit Logo */}
              <div className="relative bg-gradient-to-r from-[#0EA5E9] to-[#3B82F6] p-6 rounded-t-2xl">
                <div className="absolute inset-0 bg-black/10 rounded-t-2xl"></div>
                <div className="relative flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    {/* Block Digit Logo with Effects */}
                    <motion.div
                      animate={{
                        rotate: [0, 360],
                        scale: [1, 1.1, 1],
                      }}
                      transition={{
                        duration: 3,
                        repeat: Infinity,
                        ease: 'linear',
                      }}
                      className="relative"
                    >
                      <div className="w-16 h-16 bg-white rounded-xl flex items-center justify-center shadow-lg">
                        <div className="w-12 h-12 bg-gradient-to-br from-[#0EA5E9] to-[#3B82F6] rounded-lg flex items-center justify-center">
                          <span className="text-white font-bold text-xl">BD</span>
                        </div>
                        {/* Glow effect */}
                        <motion.div
                          animate={{
                            opacity: [0.5, 1, 0.5],
                            scale: [1, 1.2, 1],
                          }}
                          transition={{
                            duration: 2,
                            repeat: Infinity,
                            ease: 'easeInOut',
                          }}
                          className="absolute inset-0 bg-[#0EA5E9] rounded-xl blur-xl opacity-50"
                        />
                      </div>
                    </motion.div>
                    <div>
                      <h2 className="text-white font-bold text-xl">{coin.name}</h2>
                      <p className="text-white/80 text-sm">{coin.symbol} • Rank #{coin.rank}</p>
                    </div>
                  </div>
                  <button
                    onClick={onClose}
                    className="w-10 h-10 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center transition-colors"
                  >
                    <X className="w-5 h-5 text-white" />
                  </button>
                </div>
              </div>

              {/* Content */}
              <div className="p-6 space-y-6">
                {/* Price Section */}
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-600 dark:text-gray-400 text-sm mb-1">Current Price</p>
                    <p className="text-3xl font-bold text-gray-900 dark:text-white">
                      ${formatPrice(coin.price)}
                    </p>
                  </div>
                  <div className="text-right">
                    <div className="flex items-center gap-2">
                      {coin.change24h > 0 ? (
                        <TrendingUp className="w-5 h-5 text-green-500" />
                      ) : (
                        <TrendingDown className="w-5 h-5 text-red-500" />
                      )}
                      <div>
                        <p
                          className={`text-lg font-semibold ${
                            coin.change24h > 0
                              ? 'text-green-500 dark:text-green-400'
                              : 'text-red-500 dark:text-red-400'
                          }`}
                        >
                          {coin.change24h > 0 ? '+' : ''}
                          {coin.change24h.toFixed(2)}%
                        </p>
                        <p className="text-xs text-gray-600 dark:text-gray-400">24h Change</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Stats Grid */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="card p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <DollarSign className="w-4 h-4 text-[#0EA5E9]" />
                      <p className="text-gray-600 dark:text-gray-400 text-xs">Market Cap</p>
                    </div>
                    <p className="text-gray-900 dark:text-white font-semibold">
                      {formatMarketCap(coin.marketCap)}
                    </p>
                  </div>

                  <div className="card p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <BarChart3 className="w-4 h-4 text-[#0EA5E9]" />
                      <p className="text-gray-600 dark:text-gray-400 text-xs">24h Volume</p>
                    </div>
                    <p className="text-gray-900 dark:text-white font-semibold">
                      {formatVolume(coin.volume24h)}
                    </p>
                  </div>

                  <div className="card p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <TrendingUp className="w-4 h-4 text-[#0EA5E9]" />
                      <p className="text-gray-600 dark:text-gray-400 text-xs">7d Change</p>
                    </div>
                    <p
                      className={`font-semibold ${
                        coin.change7d > 0
                          ? 'text-green-500 dark:text-green-400'
                          : 'text-red-500 dark:text-red-400'
                      }`}
                    >
                      {coin.change7d > 0 ? '+' : ''}
                      {coin.change7d.toFixed(2)}%
                    </p>
                  </div>

                  <div className="card p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <Network className="w-4 h-4 text-[#0EA5E9]" />
                      <p className="text-gray-600 dark:text-gray-400 text-xs">Networks</p>
                    </div>
                    <p className="text-gray-900 dark:text-white font-semibold">
                      {coin.networks?.length || 1} Available
                    </p>
                  </div>
                </div>

                {/* Supported Networks */}
                <div className="card p-4">
                  <h3 className="text-gray-900 dark:text-white font-semibold mb-3 flex items-center gap-2">
                    <Network className="w-4 h-4 text-[#0EA5E9]" />
                    Supported Networks
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {SUPPORTED_NETWORKS.map((network) => (
                      <div
                        key={network.id}
                        className="px-3 py-1.5 bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-lg"
                      >
                        <p className="text-gray-900 dark:text-white text-xs font-medium">
                          {network.name}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-3">
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => {
                      onClose();
                      window.location.href = `/wallet/deposit?coin=${coin.symbol}`;
                    }}
                    className="flex-1 px-6 py-3 bg-gradient-to-r from-[#0EA5E9] to-[#3B82F6] text-white rounded-xl font-semibold shadow-lg hover:shadow-[#0EA5E9]/50 transition-all"
                  >
                    Deposit
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => {
                      onClose();
                      window.location.href = `/wallet/withdraw?coin=${coin.symbol}`;
                    }}
                    className="flex-1 px-6 py-3 bg-gradient-to-r from-red-500 to-orange-500 text-white rounded-xl font-semibold shadow-lg hover:shadow-red-500/50 transition-all"
                  >
                    Withdraw
                  </motion.button>
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

