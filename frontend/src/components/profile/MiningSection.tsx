'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Zap, Play, Pause, Square, TrendingUp } from 'lucide-react';

interface User {
  _id: string;
  firstName: string;
  lastName: string;
  username: string;
  email: string;
  miningStatus: string;
  hashRate: number;
  investmentAmount: number;
  [key: string]: any;
}

interface MiningSectionProps {
  user: User;
  expanded?: boolean;
}

export default function MiningSection({ user, expanded = false }: MiningSectionProps) {
  const [miningTime, setMiningTime] = useState(0);
  const [isActive, setIsActive] = useState(user.miningStatus === 'active');

  useEffect(() => {
    let interval: NodeJS.Timeout;
    
    if (isActive) {
      interval = setInterval(() => {
        setMiningTime(prev => prev + 1);
      }, 1000);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isActive]);

  const formatTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const getMiningStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-500/20 text-green-400 border-green-500/30';
      case 'inactive': return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
      case 'paused': return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
      case 'completed': return 'bg-[#0EA5E9]/20 text-[#0EA5E9] border-[#0EA5E9]/30';
      default: return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
    }
  };

  const calculateDailyEarnings = () => {
    return user.hashRate * user.investmentAmount * 0.01; // 1% daily return based on hash rate
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className={`card p-6 ${expanded ? 'col-span-full' : ''}`}
    >
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-yellow-500 to-orange-500 flex items-center justify-center">
            <Zap className="w-6 h-6 text-white" />
          </div>
          <div>
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
            Mining
        </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400">Earn passive income</p>
          </div>
        </div>
        <div className={`px-3 py-1 rounded-lg text-xs font-medium border ${getMiningStatusColor(user.miningStatus)}`}>
          {user.miningStatus.charAt(0).toUpperCase() + user.miningStatus.slice(1)}
        </div>
      </div>

      {/* Mining Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <motion.div
          whileHover={{ scale: 1.02 }}
          className="card p-4 border-[#0EA5E9]/30 bg-gray-50 dark:bg-white/5"
        >
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs text-gray-600 dark:text-gray-400 mb-1">Hash Rate</div>
              <div className="text-2xl font-bold text-gray-900 dark:text-white">
                {user.hashRate || 0}x
              </div>
              <div className="text-xs text-gray-500 dark:text-gray-500 mt-1">
                Mining multiplier
              </div>
            </div>
            <Zap className="w-8 h-8 text-[#0EA5E9]" />
          </div>
        </motion.div>
        <motion.div
          whileHover={{ scale: 1.02 }}
          className="card p-4 border-green-500/30 bg-gray-50 dark:bg-white/5"
        >
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs text-gray-600 dark:text-gray-400 mb-1">Daily Earnings</div>
              <div className="text-2xl font-bold text-gray-900 dark:text-white">
                ${calculateDailyEarnings().toFixed(2)}
              </div>
              <div className="text-xs text-gray-500 dark:text-gray-500 mt-1">
                Estimated per day
              </div>
            </div>
            <TrendingUp className="w-8 h-8 text-green-500 dark:text-green-400" />
          </div>
        </motion.div>
      </div>

      {/* Mining Timer */}
      {isActive && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="card p-4 border-green-500/30 bg-gradient-to-r from-green-500/10 to-[#0EA5E9]/10 mb-6"
        >
          <div className="text-center">
            <div className="text-sm text-gray-600 dark:text-gray-400 mb-2">Mining Active</div>
            <div className="text-3xl font-mono font-bold text-gray-900 dark:text-white mb-2">
              {formatTime(miningTime)}
            </div>
            <div className="flex items-center justify-center gap-2">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
              <span className="text-sm text-gray-600 dark:text-gray-400">Mining in progress...</span>
            </div>
          </div>
        </motion.div>
      )}

      {/* Mining Controls */}
      <div className="flex gap-3 mb-6">
        {user.miningStatus === 'inactive' && (
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setIsActive(true)}
            className="flex-1 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-xl py-3 px-4 hover:shadow-lg hover:shadow-green-500/30 transition-all font-medium flex items-center justify-center gap-2"
          >
            <Play className="w-5 h-5" />
            Start Mining
          </motion.button>
        )}
        {user.miningStatus === 'active' && (
          <>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setIsActive(false)}
              className="flex-1 bg-yellow-500/20 hover:bg-yellow-500/30 border border-yellow-500/30 text-yellow-400 rounded-xl py-3 px-4 transition-all font-medium flex items-center justify-center gap-2"
            >
              <Pause className="w-5 h-5" />
              Pause
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="flex-1 bg-red-500/20 hover:bg-red-500/30 border border-red-500/30 text-red-400 rounded-xl py-3 px-4 transition-all font-medium flex items-center justify-center gap-2"
            >
              <Square className="w-5 h-5" />
              Stop
            </motion.button>
          </>
        )}
      </div>

      {expanded && (
        <>
          {/* Mining Performance Chart */}
          <div className="border-t border-white/10 pt-6 mb-6">
            <h3 className="text-lg font-medium text-white mb-4">Performance</h3>
            <div className="card p-8 text-center">
              <TrendingUp className="w-12 h-12 mx-auto mb-4 text-gray-600" />
              <div className="text-white mb-1">Performance chart coming soon</div>
              <div className="text-sm text-gray-400 mt-2">
                Track your mining efficiency over time
              </div>
            </div>
          </div>

          {/* Mining History */}
          <div className="border-t border-white/10 pt-6 mb-6">
            <h3 className="text-lg font-medium text-white mb-4">Mining Sessions</h3>
            <div className="space-y-3">
              {/* Mock mining sessions */}
              <motion.div
                whileHover={{ scale: 1.02 }}
                className="card p-3 flex items-center justify-between"
              >
                <div className="flex items-center gap-3">
                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                  <div>
                    <div className="font-medium text-white">Session #1</div>
                    <div className="text-sm text-gray-400">Started today at 09:00 AM</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-medium text-green-400">+$12.50</div>
                  <div className="text-sm text-gray-400">2h 30m</div>
                </div>
              </motion.div>
              <motion.div
                whileHover={{ scale: 1.02 }}
                className="card p-3 flex items-center justify-between"
              >
                <div className="flex items-center gap-3">
                  <div className="w-2 h-2 bg-[#0EA5E9] rounded-full"></div>
                  <div>
                    <div className="font-medium text-white">Session #2</div>
                    <div className="text-sm text-gray-400">Yesterday at 02:00 PM</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-medium text-[#0EA5E9]">+$18.75</div>
                  <div className="text-sm text-gray-400">4h 15m</div>
                </div>
              </motion.div>
            </div>
          </div>

          {/* Mining Settings */}
          <div className="border-t border-white/10 pt-6">
            <h3 className="text-lg font-medium text-white mb-4">Settings</h3>
            <div className="space-y-3">
              <div className="card p-4 flex items-center justify-between">
                <div>
                  <div className="font-medium text-white">Auto-Mining</div>
                  <div className="text-sm text-gray-400">Automatically start mining when available</div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input type="checkbox" className="sr-only peer" />
                  <div className="w-11 h-6 bg-white/10 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-[#0EA5E9]/30 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#0EA5E9]"></div>
                </label>
              </div>
              <div className="card p-4 flex items-center justify-between">
                <div>
                  <div className="font-medium text-white">Mining Notifications</div>
                  <div className="text-sm text-gray-400">Get notified about mining status changes</div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input type="checkbox" className="sr-only peer" defaultChecked />
                  <div className="w-11 h-6 bg-white/10 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-[#0EA5E9]/30 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#0EA5E9]"></div>
                </label>
              </div>
            </div>
          </div>
        </>
      )}
    </motion.div>
  );
}
