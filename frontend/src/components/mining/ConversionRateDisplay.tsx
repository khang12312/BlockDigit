'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { TrendingUp, RefreshCw, Calendar } from 'lucide-react';
import toast from 'react-hot-toast';

interface ConversionRate {
  rate: number;
  displayRate: string;
  date: string;
}

export function ConversionRateDisplay() {
  const [rate, setRate] = useState<ConversionRate | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchRate();
  }, []);

  const fetchRate = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/v1/admin/conversion-rate/current');
      const data = await response.json();
      
      if (data.success) {
        setRate(data.data);
      }
    } catch (error) {
      console.error('Failed to fetch conversion rate:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="card p-4 animate-pulse">
        <div className="h-20 bg-secondary-700 rounded"></div>
      </div>
    );
  }

  if (!rate) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      className="card p-6 bg-gradient-to-br from-primary-500/10 to-purple-500/10 border-primary-500/30"
    >
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 bg-primary-500/20 rounded-lg flex items-center justify-center">
            <TrendingUp className="w-5 h-5 text-primary-400" />
          </div>
          <div>
            <h3 className="text-sm font-medium text-secondary-300">Today's Conversion Rate</h3>
            <p className="text-xs text-secondary-400 flex items-center gap-1">
              <Calendar className="w-3 h-3" />
              {new Date(rate.date).toLocaleDateString()}
            </p>
          </div>
        </div>
        <button
          onClick={fetchRate}
          className="p-2 hover:bg-secondary-700 rounded-lg transition-colors"
          title="Refresh rate"
        >
          <RefreshCw className="w-4 h-4 text-secondary-400" />
        </button>
      </div>

      <div className="text-center py-4">
        <div className="text-3xl font-bold text-white mb-1">
          1 USDT = <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary-400 to-purple-400">{rate.rate}</span> USDT.z
        </div>
        <p className="text-xs text-secondary-400">
          All package purchases use this rate
        </p>
      </div>

      {/* Example Conversions */}
      <div className="grid grid-cols-3 gap-2 mt-4">
        <div className="bg-secondary-800/50 rounded-lg p-2 text-center">
          <p className="text-xs text-secondary-400">$50 USDT</p>
          <p className="text-sm font-semibold text-white">{50 * rate.rate} USDT.z</p>
        </div>
        <div className="bg-secondary-800/50 rounded-lg p-2 text-center">
          <p className="text-xs text-secondary-400">$100 USDT</p>
          <p className="text-sm font-semibold text-white">{100 * rate.rate} USDT.z</p>
        </div>
        <div className="bg-secondary-800/50 rounded-lg p-2 text-center">
          <p className="text-xs text-secondary-400">$500 USDT</p>
          <p className="text-sm font-semibold text-white">{500 * rate.rate} USDT.z</p>
        </div>
      </div>
    </motion.div>
  );
}
