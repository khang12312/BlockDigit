'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { miningService } from '@/lib/api/mining';
import { useAuth } from '@/contexts/AuthContext';
import toast from 'react-hot-toast';
import {
  Zap,
  TrendingUp,
  Award,
  Check,
  Loader,
  DollarSign,
  Users,
  Target
} from 'lucide-react';

interface MiningPackage {
  _id: string;
  type: 'regular' | 'premium';
  name: string;
  description: string;
  regularPackage?: {
    amount: number;
    rewardAmount: number;
    rewardToken: string;
    requiredReferrals: number;
  };
  premiumPackage?: {
    tier: string;
    minimumDeposit: number;
    annualReturnRate: number;
    payoutFrequency: string;
  };
}

interface ConversionRate {
  rate: number;
  displayRate: string;
  date: string;
}

export function MiningPackages() {
  const [packages, setPackages] = useState<MiningPackage[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedType, setSelectedType] = useState<'regular' | 'premium'>('regular');
  const [purchasing, setPurchasing] = useState<string | null>(null);
  const [conversionRate, setConversionRate] = useState<ConversionRate | null>(null);
  const { user } = useAuth();

  useEffect(() => {
    fetchPackages();
    fetchConversionRate();
  }, [selectedType]);

  const fetchPackages = async () => {
    try {
      setLoading(true);
      const response = await miningService.getPackagesByType(selectedType);
      setPackages(response.data.data);
    } catch (error: any) {
      toast.error('Failed to load packages');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const fetchConversionRate = async () => {
    try {
      const response = await fetch('/api/v1/admin/conversion-rate/current');
      const data = await response.json();
      if (data.success) {
        setConversionRate(data.data);
      }
    } catch (error) {
      console.error('Failed to fetch conversion rate:', error);
    }
  };

  const handlePurchase = async (pkg: MiningPackage) => {
    try {
      setPurchasing(pkg._id);

      const investmentAmount = pkg.type === 'regular' 
        ? pkg.regularPackage!.amount 
        : pkg.premiumPackage!.minimumDeposit;

      // Check balance
      if (user && user.availableBalance < investmentAmount) {
        toast.error('Insufficient balance');
        return;
      }

      // Convert package ID to number (handle both _id string and id number)
      const packageId = typeof pkg._id === 'string' 
        ? parseInt(pkg._id, 10) 
        : (pkg as any).id || parseInt(pkg._id, 10);
      
      if (isNaN(packageId)) {
        toast.error('Invalid package ID');
        return;
      }

      const response = await miningService.purchasePackage({
        package_id: packageId,
        payment_method: 'balance', // Using account balance
      });
      
      toast.success('Mining package purchased successfully!');
      
      // Refresh user data or redirect
      window.location.href = '/mining/my-packages';
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Purchase failed');
      console.error(error);
    } finally {
      setPurchasing(null);
    }
  };

  return (
    <div className="space-y-8">
      {/* Package Type Selector */}
      <div className="flex justify-center">
        <div className="inline-flex bg-secondary-800 rounded-lg p-1">
          <button
            onClick={() => setSelectedType('regular')}
            className={`px-6 py-3 rounded-lg font-medium transition-all ${
              selectedType === 'regular'
                ? 'bg-primary-500 text-white'
                : 'text-secondary-300 hover:text-white'
            }`}
          >
            <Zap className="w-5 h-5 inline mr-2" />
            Regular Mining
          </button>
          <button
            onClick={() => setSelectedType('premium')}
            className={`px-6 py-3 rounded-lg font-medium transition-all ${
              selectedType === 'premium'
                ? 'bg-primary-500 text-white'
                : 'text-secondary-300 hover:text-white'
            }`}
          >
            <Award className="w-5 h-5 inline mr-2" />
            Premium Mining
          </button>
        </div>
      </div>

      {/* Packages Grid */}
      {loading ? (
        <div className="flex justify-center py-12">
          <Loader className="w-8 h-8 text-primary-500 animate-spin" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {packages.map((pkg, index) => (
            <motion.div
              key={pkg._id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className="card p-6 hover:border-primary-500/50 transition-all duration-300"
            >
              {/* Package Header */}
              <div className="text-center mb-6">
                <div className={`w-16 h-16 mx-auto mb-4 rounded-full flex items-center justify-center ${
                  pkg.type === 'regular' 
                    ? 'bg-primary-500/20 text-primary-400' 
                    : 'bg-warning-500/20 text-warning-400'
                }`}>
                  {pkg.type === 'regular' ? (
                    <Zap className="w-8 h-8" />
                  ) : (
                    <Award className="w-8 h-8" />
                  )}
                </div>
                <h3 className="text-xl font-bold text-white mb-2">{pkg.name}</h3>
                <p className="text-sm text-secondary-300">{pkg.description}</p>
              </div>

              {/* Regular Package Details */}
              {pkg.type === 'regular' && pkg.regularPackage && (
                <div className="space-y-4">
                  {/* Investment Amount */}
                  <div className="text-center py-4 bg-secondary-800/50 rounded-lg">
                    <p className="text-3xl font-bold text-white">
                      ${pkg.regularPackage.amount} <span className="text-lg">USDT</span>
                    </p>
                    <p className="text-sm text-secondary-300 mt-1">Investment Amount</p>
                  </div>

                  {/* Conversion Rate Display */}
                  {conversionRate && (
                    <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-3 text-center">
                      <p className="text-xs text-blue-400 mb-1">Today's Rate</p>
                      <p className="text-sm font-semibold text-white">{conversionRate.displayRate}</p>
                    </div>
                  )}

                  {/* Total Reward */}
                  <div className="text-center py-6 bg-gradient-to-br from-primary-500/20 to-purple-500/20 rounded-lg border border-primary-500/30">
                    <p className="text-sm text-secondary-300 mb-2">Total Reward</p>
                    <p className="text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-primary-400 to-purple-400">
                      {pkg.regularPackage.rewardAmount} {pkg.regularPackage.rewardToken}
                    </p>
                    <p className="text-xs text-success-400 mt-2">
                      {((pkg.regularPackage.rewardAmount / pkg.regularPackage.amount) * 100).toFixed(0)}% ROI
                    </p>
                  </div>

                  {/* Required Referrals */}
                  <div className="bg-secondary-800/30 rounded-lg p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Users className="w-5 h-5 text-primary-400" />
                        <span className="text-sm text-secondary-300">Required Referrals:</span>
                      </div>
                      <span className="text-xl font-bold text-white">{pkg.regularPackage.requiredReferrals}</span>
                    </div>
                    <p className="text-xs text-secondary-400 mt-2">
                      Refer {pkg.regularPackage.requiredReferrals} people to start earning rewards
                    </p>
                  </div>

                  {/* Mining Speed Info */}
                  <div className="bg-gradient-to-r from-green-500/10 to-emerald-500/10 border border-green-500/30 rounded-lg p-3">
                    <p className="text-xs text-green-400 font-medium mb-2">⚡ Progressive Mining Speed</p>
                    <div className="space-y-1 text-xs text-secondary-300">
                      <div className="flex justify-between">
                        <span>0-5 referrals:</span>
                        <span className="text-white">1.0x - 5.0x speed</span>
                      </div>
                      <div className="flex justify-between">
                        <span>6+ referrals:</span>
                        <span className="text-success-400 font-bold">10.0x RAPID! 🚀</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Premium Package Details */}
              {pkg.type === 'premium' && pkg.premiumPackage && (
                <div className="space-y-4">
                  <div className="text-center py-4 bg-secondary-800/50 rounded-lg">
                    <p className="text-3xl font-bold text-white">
                      {pkg.premiumPackage.minimumDeposit} <span className="text-lg">USDT.z</span>
                    </p>
                    <p className="text-sm text-secondary-300 mt-1">Minimum Deposit</p>
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-secondary-300">Annual Return:</span>
                      <span className="text-success-400 font-bold text-xl">
                        {pkg.premiumPackage.annualReturnRate}% APY
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-secondary-300">Payout:</span>
                      <span className="text-white font-medium capitalize">
                        {pkg.premiumPackage.payoutFrequency}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-secondary-300">Tier:</span>
                      <span className="text-warning-400 font-medium capitalize">
                        {pkg.premiumPackage.tier}
                      </span>
                    </div>
                  </div>

                  <div className="bg-secondary-800/30 rounded-lg p-3">
                    <p className="text-xs text-secondary-300 mb-2">Monthly Estimate:</p>
                    <p className="text-lg font-bold text-primary-400">
                      ~{((pkg.premiumPackage.minimumDeposit * pkg.premiumPackage.annualReturnRate) / 100 / 12).toFixed(2)} USDT.z
                    </p>
                  </div>
                </div>
              )}

              {/* Purchase Button */}
              <button
                onClick={() => handlePurchase(pkg)}
                disabled={purchasing === pkg._id}
                className="btn btn-primary w-full mt-6"
              >
                {purchasing === pkg._id ? (
                  <>
                    <Loader className="w-5 h-5 mr-2 animate-spin" />
                    Processing...
                  </>
                ) : (
                  <>
                    <DollarSign className="w-5 h-5 mr-2" />
                    Purchase Package
                  </>
                )}
              </button>
            </motion.div>
          ))}
        </div>
      )}

      {/* Info Section */}
      <div className="card p-6 bg-blue-500/10 border-blue-500/30">
        <div className="flex items-start space-x-3">
          <div className="w-8 h-8 bg-blue-500/20 rounded-full flex items-center justify-center flex-shrink-0">
            <Target className="w-4 h-4 text-blue-400" />
          </div>
          <div>
            <h4 className="text-white font-semibold mb-2">How Mining Works</h4>
            <ul className="text-sm text-secondary-300 space-y-1">
              <li>• <strong>Regular Mining:</strong> Earn USDT.z rewards by referring 6 people</li>
              <li>• <strong>Progressive Speed:</strong> Mining speed increases from 1.0x to 10.0x as you refer more people</li>
              <li>• <strong>Conversion Rate:</strong> USDT to USDT.z rate is set daily by admin</li>
              <li>• <strong>Premium Mining:</strong> Passive monthly income with guaranteed APY</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
