'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Activity, Zap, Blocks, TrendingUp } from 'lucide-react';
import { alchemyService, BlockchainData } from '@/lib/blockchain/alchemy';

interface BlockchainStatsProps {
  className?: string;
}

export function BlockchainStats({ className = "" }: BlockchainStatsProps) {
  const [blockchainData, setBlockchainData] = useState<BlockchainData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchBlockchainData();
    const interval = setInterval(fetchBlockchainData, 30000); // Update every 30 seconds
    return () => clearInterval(interval);
  }, []);

  const fetchBlockchainData = async () => {
    try {
      setLoading(true);
      const data = await alchemyService.getBlockchainData();
      setBlockchainData(data);
      setError(null);
    } catch (err) {
      setError('Failed to fetch blockchain data');
      console.error('Error fetching blockchain data:', err);
    } finally {
      setLoading(false);
    }
  };

  const formatBlockNumber = (blockNumber: string) => {
    const num = parseInt(blockNumber, 16);
    return num.toLocaleString();
  };

  const formatGasPrice = (gasPrice: string) => {
    const num = parseInt(gasPrice, 16);
    const gwei = num / 1e9;
    return `${gwei.toFixed(2)} Gwei`;
  };

  const stats = [
    {
      icon: Blocks,
      label: 'Latest Block',
      value: blockchainData ? formatBlockNumber(blockchainData.blockNumber) : '---',
      color: 'text-blue-400',
      bgColor: 'bg-blue-500/10',
      loading: loading
    },
    {
      icon: Zap,
      label: 'Gas Price',
      value: blockchainData ? formatGasPrice(blockchainData.gasPrice) : '---',
      color: 'text-yellow-400',
      bgColor: 'bg-yellow-500/10',
      loading: loading
    },
    {
      icon: Activity,
      label: 'Network Status',
      value: error ? 'Offline' : 'Online',
      color: error ? 'text-red-400' : 'text-green-400',
      bgColor: error ? 'bg-red-500/10' : 'bg-green-500/10',
      loading: loading
    },
    {
      icon: TrendingUp,
      label: 'Transactions',
      value: blockchainData ? blockchainData.transactions.length.toString() : '0',
      color: 'text-purple-400',
      bgColor: 'bg-purple-500/10',
      loading: loading
    }
  ];

  return (
    <div className={`bg-gray-900/50 backdrop-blur-sm rounded-xl p-6 border border-gray-700 ${className}`}>
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-xl font-bold text-white">Blockchain Stats</h3>
        <div className="flex items-center space-x-2">
          <div className={`w-2 h-2 rounded-full ${error ? 'bg-red-400' : 'bg-green-400'} animate-pulse`} />
          <span className="text-sm text-gray-400">
            {error ? 'Disconnected' : 'Live'}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        {stats.map((stat, index) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            className={`${stat.bgColor} rounded-lg p-4 border border-gray-700/50`}
          >
            <div className="flex items-center space-x-3">
              <div className={`p-2 rounded-lg bg-gray-800 ${stat.color}`}>
                <stat.icon className="w-5 h-5" />
              </div>
              <div className="flex-1">
                <p className="text-gray-400 text-sm">{stat.label}</p>
                <div className="flex items-center space-x-2">
                  {stat.loading ? (
                    <div className="animate-pulse bg-gray-600 h-4 w-16 rounded" />
                  ) : (
                    <span className={`font-semibold ${stat.color}`}>
                      {stat.value}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {error && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="mt-4 p-3 bg-red-500/10 border border-red-500/20 rounded-lg"
        >
          <p className="text-red-400 text-sm">{error}</p>
          <button
            onClick={fetchBlockchainData}
            className="mt-2 text-red-400 hover:text-red-300 text-sm underline"
          >
            Retry
          </button>
        </motion.div>
      )}

      {blockchainData && blockchainData.transactions.length > 0 && (
        <div className="mt-6">
          <h4 className="text-lg font-semibold text-white mb-3">Recent Transactions</h4>
          <div className="space-y-2 max-h-32 overflow-y-auto">
            {blockchainData.transactions.slice(0, 3).map((tx, index) => (
              <motion.div
                key={tx.hash}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.1 }}
                className="flex items-center justify-between p-2 bg-gray-800/50 rounded-lg"
              >
                <div className="flex-1">
                  <p className="text-white text-sm font-mono">
                    {tx.hash.slice(0, 10)}...{tx.hash.slice(-8)}
                  </p>
                  <p className="text-gray-400 text-xs">
                    {tx.from.slice(0, 6)}...{tx.from.slice(-4)} → {tx.to.slice(0, 6)}...{tx.to.slice(-4)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-green-400 text-sm">{parseFloat(tx.value).toFixed(4)} ETH</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
