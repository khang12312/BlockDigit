'use client';

import { useState, useEffect } from 'react';
import { TrustWalletLayout } from '@/components/layout/TrustWalletLayout';
import { miningService } from '@/lib/api/mining';
import { motion } from 'framer-motion';
import { 
  Zap, 
  CheckCircle, 
  Sparkles, 
  Rocket, 
  Star, 
  Crown,
  TrendingUp,
  Clock,
  Shield,
  Gift,
  ArrowRight,
  Loader2,
  Package
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useRouter } from 'next/navigation';

interface MiningPackage {
  _id?: string;
  id?: number;
  name: string;
  description?: string;
  price: number;
  reward_amount: number;
  reward_token?: string;
  duration_days: number;
  required_referrals?: number;
  base_hash_rate?: number;
  package_type?: string;
  annual_roi_percentage?: number;
  is_active?: boolean;
  // Transformed fields for display
  type?: 'regular' | 'premium';
  regularPackage?: {
    amount: number;
    dailyReturn: number;
    totalReward: number;
    duration: number;
  };
  premiumPackage?: {
    tier: string;
    minimumDeposit: number;
    annualReturnRate: number;
  };
}

export default function PackagesPage() {
  const [packages, setPackages] = useState<MiningPackage[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    fetchPackages();
  }, []);

  const fetchPackages = async () => {
    try {
      setLoading(true);
      const response = await miningService.getPackages();
      
      // Handle different response structures
      const packagesData = response.data?.data || response.data?.packages || (Array.isArray(response.data) ? response.data : []);
      
      if (packagesData && packagesData.length > 0) {
        // Transform backend data to frontend format
        const transformedPackages = packagesData.map((pkg: any) => {
          // Determine package type: premium if it has annual_roi_percentage, package_type is premium/vvip, or name contains "Premium"
          const hasAnnualROI = pkg.annual_roi_percentage && parseFloat(pkg.annual_roi_percentage) > 0;
          const isPremiumType = pkg.package_type === 'premium' || pkg.package_type === 'vvip';
          const hasPremiumInName = pkg.name && pkg.name.toLowerCase().includes('premium');
          const packageType = (hasAnnualROI || isPremiumType || hasPremiumInName) ? 'premium' : 'regular';
          
          const price = parseFloat(pkg.price || 0);
          const rewardAmount = parseFloat(pkg.reward_amount || 0);
          const durationDays = parseInt(pkg.duration_days || 0);
          const dailyReturn = durationDays > 0 ? rewardAmount / durationDays : 0;
          
          // Extract annual ROI from name if not provided (e.g., "Basic Premium 12%" -> 12)
          let annualROI = pkg.annual_roi_percentage ? parseFloat(pkg.annual_roi_percentage) : 0;
          if (!annualROI && hasPremiumInName && pkg.name) {
            const roiMatch = pkg.name.match(/(\d+)%/);
            if (roiMatch) {
              annualROI = parseFloat(roiMatch[1]);
            }
          }
          
          const transformed: MiningPackage = {
            ...pkg,
            _id: pkg._id || pkg.id?.toString(),
            id: pkg.id,
            price,
            reward_amount: rewardAmount,
            duration_days: durationDays,
            annual_roi_percentage: annualROI > 0 ? annualROI : undefined,
            type: packageType,
          };

          if (packageType === 'regular') {
            transformed.regularPackage = {
              amount: price,
              dailyReturn: parseFloat(dailyReturn.toFixed(2)),
              totalReward: rewardAmount,
              duration: durationDays,
            };
          } else {
            // Extract tier from name (Basic, Silver, Gold, Platinum) or use package_type
            let tier = 'basic';
            const nameLower = (pkg.name || '').toLowerCase();
            if (nameLower.includes('platinum')) tier = 'platinum';
            else if (nameLower.includes('gold')) tier = 'gold';
            else if (nameLower.includes('silver')) tier = 'silver';
            else if (nameLower.includes('basic')) tier = 'basic';
            else if (pkg.package_type === 'vvip') tier = 'platinum';
            else if (pkg.package_type === 'premium') tier = 'basic';
            
            transformed.premiumPackage = {
              tier,
              minimumDeposit: price,
              annualReturnRate: annualROI > 0 ? annualROI : 0,
            };
          }

          return transformed;
        });
        
        setPackages(transformedPackages);
      } else {
        setPackages([]);
      }
    } catch (error: any) {
      console.error('Failed to fetch packages:', error);
      toast.error(error.response?.data?.message || 'Failed to load packages');
      setPackages([]);
    } finally {
      setLoading(false);
    }
  };

  const handlePurchase = (pkg: MiningPackage) => {
    const packageId = pkg._id || pkg.id?.toString();
    if (packageId) {
      router.push(`/packages/${packageId}`);
    } else {
      toast.error('Invalid package');
    }
  };

  const regularPackages = packages.filter(p => p.type === 'regular');
  const premiumPackages = packages.filter(p => p.type === 'premium');

  const packageIcons = [
    { icon: Star, color: 'from-blue-500 to-cyan-500' },
    { icon: Sparkles, color: 'from-purple-500 to-pink-500' },
    { icon: Zap, color: 'from-yellow-500 to-orange-500' },
    { icon: Rocket, color: 'from-green-500 to-emerald-500' },
    { icon: Crown, color: 'from-amber-500 to-red-500' }
  ];

  return (
    <TrustWalletLayout>
      <div className="min-h-screen bg-white dark:bg-[#0B0F1C] p-4 md:p-8">
        <div className="max-w-7xl mx-auto space-y-8">
          
          {/* Hero Header */}
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center space-y-4"
          >
            <h1 className="text-4xl md:text-5xl font-bold text-gray-900 dark:text-white mb-4">
              Choose Your <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#0EA5E9] to-purple-400">Mining Package</span>
            </h1>
            <p className="text-lg md:text-xl text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
              Start earning passive income with our powerful mining packages. Select the plan that fits your investment goals.
            </p>
          </motion.div>


          {/* Loading State */}
          {loading && (
            <div className="flex flex-col items-center justify-center py-12">
              <Loader2 className="w-8 h-8 text-[#0EA5E9] animate-spin mb-4" />
              <p className="text-gray-600 dark:text-gray-400">Loading packages...</p>
            </div>
          )}

          {/* Regular Packages Section - Always show if not loading */}
          {!loading && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              {/* Section Header */}
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-gradient-to-br from-[#0EA5E9] to-purple-500 rounded-xl flex items-center justify-center shadow-lg">
                  <Zap className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h2 className="text-3xl font-bold text-gray-900 dark:text-white">Regular Mining Packages</h2>
                  <p className="text-gray-600 dark:text-gray-400">Choose a package that fits your investment goals</p>
            </div>
          </div>

              {regularPackages.length > 0 ? (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
            >
              {regularPackages.map((pkg, index) => {
                const IconComponent = packageIcons[index % packageIcons.length].icon;
                const gradientColor = packageIcons[index % packageIcons.length].color;
                const packageId = pkg._id || pkg.id?.toString() || `regular-${index}`;
                
                return (
                  <motion.div
                    key={packageId}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 }}
                    whileHover={{ y: -10, scale: 1.02 }}
                    className="relative group"
                  >
                    {/* Glow Effect */}
                    <div className={`absolute inset-0 bg-gradient-to-r ${gradientColor} opacity-0 group-hover:opacity-20 blur-xl transition-opacity duration-300 rounded-3xl`}></div>
                    
                    <div className="relative bg-gray-50 dark:bg-white/5 backdrop-blur-sm border border-gray-200 dark:border-white/10 rounded-3xl p-8 hover:border-[#0EA5E9]/50 transition-all duration-300">
                      {/* Icon */}
                      <div className={`w-16 h-16 bg-gradient-to-br ${gradientColor} rounded-2xl flex items-center justify-center mb-6 shadow-lg`}>
                        <IconComponent className="w-8 h-8 text-white" />
                      </div>

                      {/* Package Name */}
                      <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">{pkg.name}</h3>
                      <p className="text-gray-600 dark:text-gray-400 mb-6">{pkg.description || 'Mining package with great returns'}</p>

                      {/* Price */}
                      <div className="mb-6">
                        <div className="flex items-baseline gap-2">
                          <span className="text-4xl font-bold text-gray-900 dark:text-white">${pkg.regularPackage?.amount || pkg.price}</span>
                          <span className="text-gray-600 dark:text-gray-400">USDT.z</span>
                        </div>
                      </div>

                      {/* Features */}
                      <div className="space-y-3 mb-8">
                        <div className="flex items-center gap-3">
                          <CheckCircle className="w-5 h-5 text-green-500 dark:text-green-400 flex-shrink-0" />
                          <span className="text-gray-600 dark:text-gray-400">Daily Return: <span className="text-gray-900 dark:text-white font-semibold">${pkg.regularPackage?.dailyReturn || 0}</span></span>
                        </div>
                        <div className="flex items-center gap-3">
                          <CheckCircle className="w-5 h-5 text-green-500 dark:text-green-400 flex-shrink-0" />
                          <span className="text-gray-600 dark:text-gray-400">Total Reward: <span className="text-gray-900 dark:text-white font-semibold">${pkg.regularPackage?.totalReward || pkg.reward_amount || 0}</span></span>
                        </div>
                        <div className="flex items-center gap-3">
                          <Clock className="w-5 h-5 text-[#0EA5E9] flex-shrink-0" />
                          <span className="text-gray-600 dark:text-gray-400">Duration: <span className="text-gray-900 dark:text-white font-semibold">{pkg.regularPackage?.duration || pkg.duration_days || 0} days</span></span>
                        </div>
                        <div className="flex items-center gap-3">
                          <TrendingUp className="w-5 h-5 text-green-500 dark:text-green-400 flex-shrink-0" />
                          <span className="text-gray-600 dark:text-gray-400">ROI: <span className="text-green-500 dark:text-green-400 font-semibold">{pkg.regularPackage?.totalReward && pkg.regularPackage?.amount ? ((pkg.regularPackage.totalReward / pkg.regularPackage.amount - 1) * 100).toFixed(0) : 0}%</span></span>
                        </div>
                      </div>

                      {/* Purchase Button */}
                      <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => handlePurchase(pkg)}
                        className={`w-full py-4 rounded-xl font-bold text-white bg-gradient-to-r ${gradientColor} hover:shadow-lg hover:shadow-primary-500/50 transition-all duration-300 flex items-center justify-center gap-2`}
                      >
                        Get Started
                        <ArrowRight className="w-5 h-5" />
                      </motion.button>
                    </div>
                  </motion.div>
                );
              })}
                </motion.div>
              ) : (
                <div className="text-center py-12 bg-gray-50 dark:bg-white/5 rounded-2xl border border-gray-200 dark:border-white/10">
                  <Package className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">No Regular Packages Available</h3>
                  <p className="text-gray-600 dark:text-gray-400">Please check back later for available packages</p>
                </div>
              )}
            </motion.div>
          )}

          {/* Premium Packages Section - Always show if not loading */}
          {!loading && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="space-y-6 mt-16"
            >
              {/* Section Header */}
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-gradient-to-br from-amber-500 to-orange-500 rounded-xl flex items-center justify-center shadow-lg">
                  <Crown className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h2 className="text-3xl font-bold text-gray-900 dark:text-white">Premium Mining Plans</h2>
                  <p className="text-gray-600 dark:text-gray-400">Exclusive high-yield investment opportunities</p>
                </div>
              </div>

              {premiumPackages.length > 0 ? (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"
            >
              {premiumPackages.map((pkg, index) => {
                const tierColors = {
                  basic: 'from-blue-500 to-cyan-500',
                  silver: 'from-gray-400 to-gray-600',
                  gold: 'from-yellow-500 to-amber-500',
                  platinum: 'from-purple-500 to-pink-500'
                };
                const tier = pkg.premiumPackage?.tier || 'basic';
                const gradientColor = tierColors[tier as keyof typeof tierColors];
                const packageId = pkg._id || pkg.id?.toString() || `premium-${index}`;
                
                return (
                  <motion.div
                    key={packageId}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 }}
                    whileHover={{ y: -10, scale: 1.02 }}
                    className="relative group"
                  >
                    {/* Premium Badge */}
                    {tier === 'platinum' && (
                      <div className="absolute -top-4 left-1/2 transform -translate-x-1/2 z-10">
                        <div className="bg-gradient-to-r from-purple-500 to-pink-500 text-white px-4 py-1 rounded-full text-xs font-bold flex items-center gap-1">
                          <Crown className="w-3 h-3" />
                          MOST POPULAR
                        </div>
                      </div>
                    )}

                    <div className={`absolute inset-0 bg-gradient-to-r ${gradientColor} opacity-0 group-hover:opacity-20 blur-xl transition-opacity duration-300 rounded-3xl`}></div>
                    
                    <div className="relative bg-gray-50 dark:bg-white/5 backdrop-blur-sm border border-gray-200 dark:border-white/10 rounded-3xl p-6 hover:border-[#0EA5E9]/50 transition-all duration-300">
                      {/* Tier Badge */}
                      <div className={`w-12 h-12 bg-gradient-to-br ${gradientColor} rounded-xl flex items-center justify-center mb-4 shadow-lg`}>
                        <Crown className="w-6 h-6 text-white" />
                      </div>

                      <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2 capitalize">{tier}</h3>
                      <p className="text-gray-600 dark:text-gray-400 text-sm mb-4">{pkg.description || 'Premium mining package'}</p>

                      {/* APY */}
                      <div className="mb-6">
                        <div className="text-center py-4 bg-gray-100 dark:bg-white/5 rounded-xl">
                          <div className="text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-green-500 to-emerald-400">
                            {pkg.premiumPackage?.annualReturnRate || pkg.annual_roi_percentage || 0}%
                          </div>
                          <div className="text-sm text-gray-600 dark:text-gray-400 mt-1">Annual APY</div>
                        </div>
                      </div>

                      {/* Min Deposit */}
                      <div className="mb-6">
                        <div className="text-gray-600 dark:text-gray-400 text-sm">Minimum Deposit</div>
                        <div className="text-2xl font-bold text-gray-900 dark:text-white">${pkg.premiumPackage?.minimumDeposit || pkg.price || 0}</div>
                      </div>

                      {/* Features */}
                      <div className="space-y-2 mb-6">
                        <div className="flex items-center gap-2 text-sm">
                          <CheckCircle className="w-4 h-4 text-green-500 dark:text-green-400" />
                          <span className="text-gray-600 dark:text-gray-400">Monthly Payouts</span>
                        </div>
                        <div className="flex items-center gap-2 text-sm">
                          <CheckCircle className="w-4 h-4 text-green-500 dark:text-green-400" />
                          <span className="text-gray-600 dark:text-gray-400">Flexible Withdrawal</span>
                        </div>
                        <div className="flex items-center gap-2 text-sm">
                          <Shield className="w-4 h-4 text-[#0EA5E9]" />
                          <span className="text-gray-600 dark:text-gray-400">Secure Investment</span>
                        </div>
                      </div>

                      <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => handlePurchase(pkg)}
                        className={`w-full py-3 rounded-xl font-bold text-white bg-gradient-to-r ${gradientColor} hover:shadow-lg transition-all duration-300`}
                      >
                        Invest Now
                      </motion.button>
                    </div>
                  </motion.div>
                );
              })}
            </motion.div>
              ) : (
                <div className="text-center py-12 bg-gray-50 dark:bg-white/5 rounded-2xl border border-gray-200 dark:border-white/10">
                  <Crown className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">No Premium Packages Available</h3>
                  <p className="text-gray-600 dark:text-gray-400">Please check back later for available packages</p>
                </div>
              )}
            </motion.div>
          )}

          {/* Empty State - Only show if both sections are empty */}
          {!loading && packages.length === 0 && (
            <div className="text-center py-12">
              <Package className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">No Packages Available</h3>
              <p className="text-gray-600 dark:text-gray-400">Please check back later for available packages</p>
            </div>
          )}

          {/* Features Section */}
          {!loading && packages.length > 0 && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-16"
          >
              <div className="bg-gray-50 dark:bg-white/5 backdrop-blur-sm border border-gray-200 dark:border-white/10 rounded-2xl p-6 text-center">
                <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-emerald-500 rounded-xl flex items-center justify-center mx-auto mb-4">
                <Shield className="w-6 h-6 text-white" />
              </div>
                <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">Secure & Safe</h3>
                <p className="text-gray-600 dark:text-gray-400 text-sm">Bank-level security with 256-bit encryption</p>
            </div>

              <div className="bg-gray-50 dark:bg-white/5 backdrop-blur-sm border border-gray-200 dark:border-white/10 rounded-2xl p-6 text-center">
                <div className="w-12 h-12 bg-gradient-to-br from-[#0EA5E9] to-purple-500 rounded-xl flex items-center justify-center mx-auto mb-4">
                <Zap className="w-6 h-6 text-white" />
              </div>
                <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">Instant Activation</h3>
                <p className="text-gray-600 dark:text-gray-400 text-sm">Start earning immediately after purchase</p>
            </div>

              <div className="bg-gray-50 dark:bg-white/5 backdrop-blur-sm border border-gray-200 dark:border-white/10 rounded-2xl p-6 text-center">
              <div className="w-12 h-12 bg-gradient-to-br from-amber-500 to-orange-500 rounded-xl flex items-center justify-center mx-auto mb-4">
                <Gift className="w-6 h-6 text-white" />
              </div>
                <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">Bonus Rewards</h3>
                <p className="text-gray-600 dark:text-gray-400 text-sm">Earn extra with referral bonuses</p>
            </div>
          </motion.div>
          )}

        </div>
      </div>
    </TrustWalletLayout>
  );
}
