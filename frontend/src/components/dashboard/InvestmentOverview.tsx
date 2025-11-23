'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { miningService } from '@/lib/api/mining';
import { useAuth } from '@/contexts/AuthContext';
import {
  DollarSign,
  TrendingUp,
  Package,
  Clock,
  CheckCircle,
  Loader
} from 'lucide-react';

export function InvestmentOverview() {
  const [packages, setPackages] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  useEffect(() => {
    fetchPackages();
  }, []);

  const fetchPackages = async () => {
    try {
      setLoading(true);
      const response = await miningService.getMyPackages();
      setPackages(response.data.data);
    } catch (error) {
      console.error('Failed to fetch packages:', error);
    } finally {
      setLoading(false);
    }
  };

  const totalInvested = packages.reduce((sum, pkg) => sum + (pkg.investmentAmount || 0), 0);
  const totalEarned = packages.reduce((sum, pkg) => sum + (pkg.totalEarnings || 0), 0);
  const activePackages = packages.filter(pkg => pkg.status === 'active').length;

  if (loading) {
    return (
      <div className="card p-6">
        <div className="flex justify-center py-8">
          <Loader className="w-6 h-6 text-primary-500 animate-spin" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Investment Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="card p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-secondary-300">Total Invested</span>
            <DollarSign className="w-4 h-4 text-warning-400" />
          </div>
          <p className="text-2xl font-bold text-white">{totalInvested.toFixed(2)} USDT.z</p>
        </div>

        <div className="card p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-secondary-300">Total Earned</span>
            <TrendingUp className="w-4 h-4 text-success-400" />
          </div>
          <p className="text-2xl font-bold text-white">{totalEarned.toFixed(2)} USDT.z</p>
        </div>

        <div className="card p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-secondary-300">Active Packages</span>
            <Package className="w-4 h-4 text-primary-400" />
          </div>
          <p className="text-2xl font-bold text-white">{activePackages}</p>
        </div>
      </div>

      {/* Package List */}
      <div className="card p-6">
        <h3 className="text-lg font-semibold text-white mb-4">Your Mining Packages</h3>
        
        {packages.length === 0 ? (
          <div className="text-center py-8">
            <Package className="w-12 h-12 text-secondary-500 mx-auto mb-3" />
            <p className="text-secondary-300">No mining packages yet</p>
            <p className="text-sm text-secondary-400 mt-1">Purchase a package to start earning</p>
          </div>
        ) : (
          <div className="space-y-4">
            {packages.map((pkg, index) => (
              <motion.div
                key={pkg._id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="bg-secondary-800/30 rounded-lg p-4 border border-secondary-700"
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center space-x-3">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                      pkg.packageType === 'regular' 
                        ? 'bg-primary-500/20 text-primary-400'
                        : 'bg-warning-500/20 text-warning-400'
                    }`}>
                      {pkg.packageType === 'regular' ? '⚡' : '👑'}
                    </div>
                    <div>
                      <h4 className="text-white font-medium">
                        {pkg.packageType === 'regular' ? 'Regular Mining' : 'Premium Mining'}
                      </h4>
                      <p className="text-xs text-secondary-400">
                        Started {new Date(pkg.startDate).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  
                  <div className={`px-3 py-1 rounded-full text-xs font-medium ${
                    pkg.status === 'active' 
                      ? 'bg-success-500/20 text-success-400'
                      : pkg.status === 'completed'
                      ? 'bg-blue-500/20 text-blue-400'
                      : 'bg-secondary-600/50 text-secondary-300'
                  }`}>
                    {pkg.status}
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div>
                    <p className="text-xs text-secondary-400 mb-1">Invested</p>
                    <p className="text-white font-medium">{pkg.investmentAmount} USDT.z</p>
                  </div>
                  
                  <div>
                    <p className="text-xs text-secondary-400 mb-1">Earned</p>
                    <p className="text-success-400 font-medium">{pkg.totalEarnings.toFixed(2)} USDT.z</p>
                  </div>

                  {pkg.packageType === 'regular' && (
                    <>
                      <div>
                        <p className="text-xs text-secondary-400 mb-1">Current Level</p>
                        <p className="text-primary-400 font-medium">Level {pkg.regularMining.currentLevel}</p>
                      </div>
                      
                      <div>
                        <p className="text-xs text-secondary-400 mb-1">Mining Speed</p>
                        <p className="text-warning-400 font-medium">{pkg.regularMining.miningSpeed}x</p>
                      </div>
                    </>
                  )}

                  {pkg.packageType === 'premium' && (
                    <>
                      <div>
                        <p className="text-xs text-secondary-400 mb-1">APY</p>
                        <p className="text-warning-400 font-medium">{pkg.premiumMining.annualReturnRate}%</p>
                      </div>
                      
                      <div>
                        <p className="text-xs text-secondary-400 mb-1">Monthly Payout</p>
                        <p className="text-success-400 font-medium">{pkg.premiumMining.monthlyPayout?.toFixed(2)} USDT.z</p>
                      </div>
                    </>
                  )}
                </div>

                {/* Progress for Regular Mining */}
                {pkg.packageType === 'regular' && (
                  <div className="mt-4 pt-4 border-t border-secondary-700">
                    <div className="flex items-center justify-between text-xs mb-2">
                      <span className="text-secondary-400">Level Progress</span>
                      <span className="text-white">
                        {pkg.regularMining.level1.completed && pkg.regularMining.level2.completed && pkg.regularMining.level3.completed
                          ? 'All Levels Complete'
                          : pkg.regularMining.level2.completed
                          ? 'Level 2 Complete'
                          : pkg.regularMining.level1.completed
                          ? 'Level 1 Complete'
                          : 'In Progress'}
                      </span>
                    </div>
                    <div className="flex space-x-2">
                      <div className={`flex-1 h-2 rounded-full ${
                        pkg.regularMining.level1.completed ? 'bg-success-500' : 'bg-secondary-700'
                      }`} />
                      <div className={`flex-1 h-2 rounded-full ${
                        pkg.regularMining.level2.completed ? 'bg-success-500' : 'bg-secondary-700'
                      }`} />
                      <div className={`flex-1 h-2 rounded-full ${
                        pkg.regularMining.level3.completed ? 'bg-success-500' : 'bg-secondary-700'
                      }`} />
                    </div>
                  </div>
                )}
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
