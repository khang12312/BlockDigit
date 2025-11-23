'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { motion } from 'framer-motion';
import { 
  ArrowLeft, 
  Zap, 
  Award, 
  DollarSign, 
  Users, 
  TrendingUp, 
  CheckCircle,
  Clock,
  Target,
  Loader,
  Wallet,
  Copy,
  ExternalLink,
  AlertCircle,
  Loader2,
  ChevronDown,
  Plus
} from 'lucide-react';
import { miningService } from '@/lib/api/mining';
import { walletService } from '@/lib/api/wallet';
import toast from 'react-hot-toast';
import { AnimatePresence } from 'framer-motion';
import { useAuth } from '@/contexts/AuthContext';

export default function PackageDetailPage() {
  const params = useParams();
  const router = useRouter();
  const [pkg, setPkg] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [purchasing, setPurchasing] = useState(false);
  const [showPurchaseModal, setShowPurchaseModal] = useState(false);
  const [selectedNetwork, setSelectedNetwork] = useState<string>('ethereum');
  const [selectedToken, setSelectedToken] = useState<string>('usdt');
  const [adminAddress, setAdminAddress] = useState<string>('');
  const [loadingAdminAddress, setLoadingAdminAddress] = useState(false);
  const [userWallets, setUserWallets] = useState<Array<{address: string; network: string; is_primary: boolean}>>([]);
  const [selectedUserWallet, setSelectedUserWallet] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [userAssets, setUserAssets] = useState<Array<{
    network: string;
    token: string;
    balance: number;
    address: string;
    symbol: string;
  }>>([]);
  const [loadingAssets, setLoadingAssets] = useState(false);
  const [selectedAsset, setSelectedAsset] = useState<{
    network: string;
    token: string;
    balance: number;
    address: string;
    symbol: string;
  } | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'balance' | 'blockchain'>('balance');
  const { user } = useAuth();

  useEffect(() => {
    if (params.id) {
      fetchPackageDetails();
    }
  }, [params.id]);

  const fetchPackageDetails = async () => {
    try {
      setLoading(true);
      const response = await miningService.getPackageById(params.id as string);
      const rawPkg = response.data.data;
      
      // Transform package data similar to packages list
      const hasAnnualROI = rawPkg.annual_roi_percentage && parseFloat(rawPkg.annual_roi_percentage) > 0;
      const isPremiumType = rawPkg.package_type === 'premium' || rawPkg.package_type === 'vvip';
      const hasPremiumInName = rawPkg.name && rawPkg.name.toLowerCase().includes('premium');
      const packageType = (hasAnnualROI || isPremiumType || hasPremiumInName) ? 'premium' : 'regular';
      
      const price = parseFloat(rawPkg.price || 0);
      const rewardAmount = parseFloat(rawPkg.reward_amount || 0);
      const durationDays = parseInt(rawPkg.duration_days || 0);
      const dailyReturn = durationDays > 0 ? rewardAmount / durationDays : 0;
      
      // Extract annual ROI from name if not provided
      let annualROI = rawPkg.annual_roi_percentage ? parseFloat(rawPkg.annual_roi_percentage) : 0;
      if (!annualROI && hasPremiumInName && rawPkg.name) {
        const roiMatch = rawPkg.name.match(/(\d+)%/);
        if (roiMatch) {
          annualROI = parseFloat(roiMatch[1]);
        }
      }
      
      const transformed = {
        ...rawPkg,
        _id: rawPkg.id?.toString(),
        id: rawPkg.id,
        price,
        reward_amount: rewardAmount,
        duration_days: durationDays,
        annual_roi_percentage: annualROI > 0 ? annualROI : undefined,
        type: packageType,
      };

      if (packageType === 'regular') {
        // Parse milestone_rewards if available, otherwise use defaults
        let milestoneRewards: Record<string, number> = {};
        if (rawPkg.milestone_rewards) {
          try {
            if (typeof rawPkg.milestone_rewards === 'string') {
              milestoneRewards = JSON.parse(rawPkg.milestone_rewards);
            } else {
              milestoneRewards = rawPkg.milestone_rewards;
            }
          } catch (e) {
            console.error('Failed to parse milestone_rewards:', e);
          }
        }

        // Default referral requirements
        // Level 1: Direct referrals (typically 2-3)
        // Level 2: Total referrals matching milestone "6"
        // Level 3: Total referrals matching milestone "36"
        const requiredReferrals = {
          level1: rawPkg.level1_required_referrals || 2,  // Direct referrals
          level2: rawPkg.level2_required_referrals || 6,  // Total referrals (milestone "6")
          level3: rawPkg.level3_required_referrals || 36  // Total referrals (milestone "36")
        };

        // Default level rewards based on milestone_rewards or calculate from totalReward
        // milestone_rewards structure: { "6": 100, "36": 150, "216": 250, "1296": 5000 }
        // Map to levels: Level 1 -> 6 referrals, Level 2 -> 36 referrals, Level 3 -> 216 referrals
        const calculateLevelReward = (level: number, total: number) => {
          // Map level to milestone referral count
          const milestoneMapping: Record<number, string> = { 
            1: "6",   // Level 1 at 6 referrals
            2: "36",  // Level 2 at 36 referrals
            3: "216"  // Level 3 at 216 referrals
          };
          
          const milestoneKey = milestoneMapping[level];
          if (milestoneKey && milestoneRewards[milestoneKey]) {
            return parseFloat(milestoneRewards[milestoneKey].toString());
          }
          
          // Otherwise, use percentage of total reward
          // Level 1: 10%, Level 2: 20%, Level 3: 70%
          const percentages: Record<number, number> = { 1: 0.1, 2: 0.2, 3: 0.7 };
          return total * (percentages[level] || 0);
        };

        transformed.regularPackage = {
          amount: price,
          dailyReturn: parseFloat(dailyReturn.toFixed(2)),
          totalReward: rewardAmount,
          duration: durationDays,
          requiredReferrals: requiredReferrals,
          level1Reward: rawPkg.level1_reward 
            ? parseFloat(rawPkg.level1_reward.toString())
            : calculateLevelReward(1, rewardAmount),
          level2Reward: rawPkg.level2_reward 
            ? parseFloat(rawPkg.level2_reward.toString())
            : calculateLevelReward(2, rewardAmount),
          level3Reward: rawPkg.level3_reward 
            ? parseFloat(rawPkg.level3_reward.toString())
            : calculateLevelReward(3, rewardAmount)
        };
      } else {
        let tier = 'basic';
        const nameLower = (rawPkg.name || '').toLowerCase();
        if (nameLower.includes('platinum')) tier = 'platinum';
        else if (nameLower.includes('gold')) tier = 'gold';
        else if (nameLower.includes('silver')) tier = 'silver';
        else if (nameLower.includes('basic')) tier = 'basic';
        else if (rawPkg.package_type === 'vvip') tier = 'platinum';
        else if (rawPkg.package_type === 'premium') tier = 'basic';
        
        transformed.premiumPackage = {
          tier,
          minimumDeposit: price,
          annualReturnRate: annualROI > 0 ? annualROI : 0,
        };
      }
      
      // Preserve the original ID from raw package
      transformed.id = rawPkg.id || rawPkg._id || parseInt(params.id as string);
      
      setPkg(transformed);
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to load package details');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  // Load user assets when modal opens and reset payment method
  useEffect(() => {
    if (showPurchaseModal) {
      setPaymentMethod('balance'); // Default to balance payment
      loadUserAssets();
    }
  }, [showPurchaseModal]);

  // Load admin address when network/token changes (only for blockchain payment)
  useEffect(() => {
    if (showPurchaseModal && paymentMethod === 'blockchain' && selectedNetwork && selectedToken) {
      loadAdminAddress();
      loadUserWallets();
    }
  }, [showPurchaseModal, paymentMethod, selectedNetwork, selectedToken]);

  // Load user's assets across all networks
  const loadUserAssets = async () => {
    try {
      setLoadingAssets(true);
      const assets: Array<{
        network: string;
        token: string;
        balance: number;
        address: string;
        symbol: string;
      }> = [];

      const networks = ['ethereum', 'polygon', 'bsc'];
      const tokens = ['usdt', 'native'];

      // Fetch balances for all networks
      for (const network of networks) {
        try {
          const balanceResponse = await walletService.getBalance(network);
          if (balanceResponse.success && balanceResponse.data) {
            const walletAddress = balanceResponse.data.walletAddress || balanceResponse.data.address;
            const blockchain = balanceResponse.data.blockchain;

            // Add USDT balance if available
            if (blockchain?.usdt && parseFloat(blockchain.usdt.balance) > 0) {
              assets.push({
                network,
                token: 'usdt',
                balance: parseFloat(blockchain.usdt.balance),
                address: walletAddress,
                symbol: 'USDT'
              });
            }

            // Add native token balance if available
            if (blockchain?.native && parseFloat(blockchain.native.balance) > 0) {
              const nativeSymbol = network === 'ethereum' ? 'ETH' : network === 'polygon' ? 'MATIC' : 'BNB';
              assets.push({
                network,
                token: 'native',
                balance: parseFloat(blockchain.native.balance),
                address: walletAddress,
                symbol: nativeSymbol
              });
            }
          }
        } catch (networkError) {
          console.error(`Failed to load balance for ${network}:`, networkError);
          // Continue with other networks
        }
      }

      setUserAssets(assets);
      
      // Auto-select first asset if available and none selected
      if (assets.length > 0 && !selectedAsset) {
        handleAssetSelect(assets[0]);
      }
    } catch (error) {
      console.error('Failed to load user assets:', error);
      toast.error('Failed to load your assets');
    } finally {
      setLoadingAssets(false);
    }
  };

  // Handle asset selection - auto-update network, token, and admin address
  const handleAssetSelect = (asset: {
    network: string;
    token: string;
    balance: number;
    address: string;
    symbol: string;
  }) => {
    setSelectedAsset(asset);
    setSelectedNetwork(asset.network);
    setSelectedToken(asset.token);
    setSelectedUserWallet(asset.address);
    setAdminAddress(''); // Will be loaded in useEffect
  };

  const loadUserWallets = async () => {
    try {
      const response = await walletService.getAddresses();
      if (response.success && response.data) {
        const wallets: Array<{address: string; network: string; is_primary: boolean}> = [];
        
        // Get wallets for the selected network
        if (response.data.userWallets) {
          response.data.userWallets
            .filter((w: any) => w.network === selectedNetwork)
            .forEach((w: any) => {
              wallets.push({
                address: w.address,
                network: w.network,
                is_primary: w.is_primary || false
              });
            });
        }
        
        // Sort by primary first
        wallets.sort((a, b) => (b.is_primary ? 1 : 0) - (a.is_primary ? 1 : 0));
        
        setUserWallets(wallets);
        if (wallets.length > 0 && !selectedUserWallet) {
          setSelectedUserWallet(wallets[0].address);
        } else if (selectedAsset) {
          // Use selected asset's address if available
          setSelectedUserWallet(selectedAsset.address);
        }
      }
    } catch (error) {
      console.error('Failed to load user wallets:', error);
      toast.error('Failed to load your wallets');
    }
  };

  const loadAdminAddress = async () => {
    try {
      setLoadingAdminAddress(true);
      const response = await miningService.getAdminAddress(selectedNetwork, selectedToken);
      if (response.data.success && response.data.data && response.data.data.admin_wallet_address) {
        setAdminAddress(response.data.data.admin_wallet_address);
      } else if (response.data.success === false) {
        // Address not configured - this is expected if admin hasn't configured addresses yet
        setAdminAddress('');
        // Don't log warning or show toast - this is a normal state
      }
    } catch (error: any) {
      // Only log/show error if it's an actual error (not just missing configuration)
      if (error.response?.status === 500) {
        console.error('Failed to load admin address:', error);
        const errorMsg = error.response?.data?.error || error.response?.data?.message || 'Failed to load admin wallet address';
        toast.error(errorMsg);
      }
      setAdminAddress('');
    } finally {
      setLoadingAdminAddress(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    toast.success('Address copied to clipboard!');
    setTimeout(() => setCopied(false), 2000);
  };

  const handlePurchase = async () => {
    try {
      if (!pkg) {
        toast.error('Package not loaded');
        return;
      }

      // Validate based on payment method
      if (paymentMethod === 'balance') {
        // Balance payment validation
        if (!user) {
          toast.error('Please login to continue');
          return;
        }
        if (parseFloat(String(user.balance || 0)) < parseFloat(String(pkg.price || 0))) {
          toast.error('Insufficient balance. Please deposit funds first.');
          return;
        }
      } else {
        // Blockchain payment validation
        // Check if we have a wallet address (either from userWallets or from selectedAsset)
        const walletAddress = selectedUserWallet || selectedAsset?.address;
        if (!walletAddress) {
          toast.error('Please select your wallet address or create a wallet');
          return;
        }

        if (!adminAddress) {
          toast.error('Admin wallet address not available. Please try again.');
          return;
        }
      }
      
      setPurchasing(true);
      
      // Use package ID (can be id or _id)
      // The raw package from API should have id field
      const packageId = pkg.id || pkg._id || params.id;

      if (!packageId) {
        toast.error('Invalid package ID');
        setPurchasing(false);
        return;
      }

      // Convert to integer
      const packageIdInt = parseInt(packageId.toString(), 10);
      if (isNaN(packageIdInt)) {
        toast.error('Package ID must be a valid number');
        setPurchasing(false);
        return;
      }

      // Prepare purchase data based on payment method
      const purchaseData: any = {
        package_id: packageIdInt,
        payment_method: paymentMethod
      };

      // Only add blockchain fields if using blockchain payment
      if (paymentMethod === 'blockchain') {
        // Ensure network is lowercase and valid
        const normalizedNetwork = selectedNetwork?.toLowerCase();
        if (!['ethereum', 'polygon', 'bsc'].includes(normalizedNetwork)) {
          toast.error('Invalid network selected');
          return;
        }
        
        // Ensure token type is lowercase and valid
        const normalizedToken = selectedToken?.toLowerCase();
        if (!['usdt', 'native'].includes(normalizedToken)) {
          toast.error('Invalid token type selected');
          return;
        }
        
        purchaseData.blockchain_network = normalizedNetwork;
        purchaseData.token_type = normalizedToken;
        // Use wallet address from selectedAsset if selectedUserWallet is not set
        const walletAddress = selectedUserWallet || selectedAsset?.address;
        if (!walletAddress) {
          toast.error('Wallet address is required for blockchain payment');
          return;
        }
        purchaseData.user_wallet_address = walletAddress;
      }
      
      console.log('Purchase data being sent:', purchaseData);

      const response = await miningService.purchasePackage(purchaseData);

      if (response.data.success) {
        toast.success('Package purchase request submitted successfully! Awaiting admin approval.');
        setShowPurchaseModal(false);
        router.push('/mining');
      }
    } catch (error: any) {
      console.error('Purchase error:', error);
      console.error('Error response:', error.response?.data);
      console.error('Error status:', error.response?.status);
      console.error('Full error:', JSON.stringify(error.response?.data, null, 2));
      
      // Handle validation errors
      if (error.response?.data?.errors && Array.isArray(error.response.data.errors)) {
        const validationErrors = error.response.data.errors.map((err: any) => err.msg || err.message).join(', ');
        toast.error(`Validation error: ${validationErrors}`);
      } else if (error.response?.data?.error === 'You already have a pending purchase request for this package') {
        // Handle duplicate purchase request
        const existingRequest = error.response?.data?.existing_request;
        if (existingRequest) {
          toast.error(
            `${error.response?.data?.message || 'You already have a pending purchase request for this package.'} Request ID: ${existingRequest.id}. Please wait for admin approval or contact support to cancel.`,
            { duration: 8000 }
          );
          
          // Optionally, you can add a button to cancel via a modal or separate action
          console.log('Existing pending request:', existingRequest);
        } else {
          toast.error(error.response?.data?.error || 'You already have a pending purchase request for this package.');
        }
      } else {
        const errorMessage = error.response?.data?.error || error.response?.data?.message || error.message || 'Purchase failed';
        toast.error(errorMessage);
        
        // If it's the balance error for blockchain payment, show a more helpful message
        if (errorMessage.includes('Insufficient balance') && paymentMethod === 'blockchain') {
          toast.error('Backend error: Balance check should be skipped for blockchain payments. Please check backend logs.');
        }
      }
    } finally {
      setPurchasing(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center min-h-screen">
          <Loader className="w-8 h-8 text-primary-500 animate-spin" />
        </div>
      </DashboardLayout>
    );
  }

  if (!pkg) {
    return (
      <DashboardLayout>
        <div className="text-center py-12">
          <p className="text-secondary-300">Package not found</p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="min-h-screen bg-gradient-to-br from-secondary-900 via-black to-secondary-900 p-4 md:p-8">
        <div className="max-w-5xl mx-auto">
          {/* Back Button */}
          <button
            onClick={() => router.back()}
            className="flex items-center space-x-2 text-secondary-300 hover:text-white mb-6 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
            <span>Back to Packages</span>
          </button>

          {/* Package Header */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="card p-8 mb-8"
          >
            <div className="flex items-start justify-between">
              <div className="flex items-start space-x-6">
                <div className={`w-20 h-20 rounded-2xl flex items-center justify-center ${
                  pkg.type === 'regular' 
                    ? 'bg-primary-500/20 text-primary-400' 
                    : 'bg-warning-500/20 text-warning-400'
                }`}>
                  {pkg.type === 'regular' ? (
                    <Zap className="w-10 h-10" />
                  ) : (
                    <Award className="w-10 h-10" />
                  )}
                </div>
                <div>
                  <h1 className="text-4xl font-bold text-white mb-2">{pkg.name}</h1>
                  <p className="text-secondary-300 text-lg">{pkg.description}</p>
                  <div className="flex items-center space-x-4 mt-4">
                    <span className={`px-4 py-1 rounded-full text-sm font-medium ${
                      pkg.type === 'regular'
                        ? 'bg-primary-500/20 text-primary-400'
                        : 'bg-warning-500/20 text-warning-400'
                    }`}>
                      {pkg.type === 'regular' ? 'Regular Mining' : 'Premium Mining'}
                    </span>
                    <span className="text-secondary-400 text-sm">
                      <Clock className="w-4 h-4 inline mr-1" />
                      Active Package
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Main Details */}
            <div className="lg:col-span-2 space-y-6">
              {/* Regular Package Details */}
              {pkg.type === 'regular' && pkg.regularPackage && (
                <>
                  {/* Investment Amount */}
                  <div className="card p-6">
                    <h2 className="text-xl font-bold text-white mb-4 flex items-center">
                      <DollarSign className="w-6 h-6 mr-2 text-primary-400" />
                      Investment Details
                    </h2>
                    <div className="bg-secondary-800/50 rounded-lg p-6 text-center">
                      <p className="text-5xl font-bold text-white mb-2">
                        {pkg.regularPackage.amount}
                        <span className="text-2xl text-secondary-300 ml-2">USDT</span>
                      </p>
                      <p className="text-secondary-400">Initial Investment Required</p>
                    </div>
                  </div>

                  {/* Reward Structure */}
                  <div className="card p-6">
                    <h2 className="text-xl font-bold text-white mb-4 flex items-center">
                      <TrendingUp className="w-6 h-6 mr-2 text-success-400" />
                      Reward Structure
                    </h2>
                    <div className="space-y-4">
                      <div className="flex items-center justify-between p-4 bg-secondary-800/30 rounded-lg">
                        <div>
                          <p className="text-white font-medium">Level 1 Reward</p>
                          <p className="text-sm text-secondary-400">
                            Complete {pkg.regularPackage.requiredReferrals.level1} referrals
                          </p>
                        </div>
                        <p className="text-2xl font-bold text-success-400">
                          {pkg.regularPackage.level1Reward} USDT.z
                        </p>
                      </div>
                      <div className="flex items-center justify-between p-4 bg-secondary-800/30 rounded-lg">
                        <div>
                          <p className="text-white font-medium">Level 2 Reward</p>
                          <p className="text-sm text-secondary-400">
                            Complete {pkg.regularPackage.requiredReferrals.level2} referrals
                          </p>
                        </div>
                        <p className="text-2xl font-bold text-success-400">
                          {pkg.regularPackage.level2Reward} USDT.z
                        </p>
                      </div>
                      <div className="flex items-center justify-between p-4 bg-secondary-800/30 rounded-lg">
                        <div>
                          <p className="text-white font-medium">Level 3 Reward</p>
                          <p className="text-sm text-secondary-400">
                            Complete {pkg.regularPackage.requiredReferrals.level3} referrals
                          </p>
                        </div>
                        <p className="text-2xl font-bold text-success-400">
                          {pkg.regularPackage.level3Reward} USDT.z
                        </p>
                      </div>
                      <div className="flex items-center justify-between p-4 bg-gradient-to-r from-primary-500/20 to-success-500/20 rounded-lg border border-primary-500/30">
                        <div>
                          <p className="text-white font-bold text-lg">Total Potential Reward</p>
                          <p className="text-sm text-secondary-300">Complete all levels</p>
                        </div>
                        <p className="text-3xl font-bold text-primary-400">
                          {pkg.regularPackage.totalReward} USDT.z
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Referral Requirements */}
                  <div className="card p-6">
                    <h2 className="text-xl font-bold text-white mb-4 flex items-center">
                      <Users className="w-6 h-6 mr-2 text-blue-400" />
                      Referral Requirements
                    </h2>
                    <div className="space-y-3">
                      <div className="flex items-center space-x-3 p-3 bg-secondary-800/30 rounded-lg">
                        <CheckCircle className="w-5 h-5 text-primary-400" />
                        <span className="text-white">Level 1: {pkg.regularPackage.requiredReferrals.level1} direct referrals</span>
                      </div>
                      <div className="flex items-center space-x-3 p-3 bg-secondary-800/30 rounded-lg">
                        <CheckCircle className="w-5 h-5 text-primary-400" />
                        <span className="text-white">Level 2: {pkg.regularPackage.requiredReferrals.level2} total referrals</span>
                      </div>
                      <div className="flex items-center space-x-3 p-3 bg-secondary-800/30 rounded-lg">
                        <CheckCircle className="w-5 h-5 text-primary-400" />
                        <span className="text-white">Level 3: {pkg.regularPackage.requiredReferrals.level3} total referrals</span>
                      </div>
                    </div>
                  </div>
                </>
              )}

              {/* Premium Package Details */}
              {pkg.type === 'premium' && pkg.premiumPackage && (
                <>
                  <div className="card p-6">
                    <h2 className="text-xl font-bold text-white mb-4 flex items-center">
                      <Award className="w-6 h-6 mr-2 text-warning-400" />
                      Premium Mining Details
                    </h2>
                    <div className="space-y-4">
                      <div className="bg-secondary-800/50 rounded-lg p-6 text-center">
                        <p className="text-5xl font-bold text-white mb-2">
                          {pkg.premiumPackage.minimumDeposit}
                          <span className="text-2xl text-secondary-300 ml-2">USDT</span>
                        </p>
                        <p className="text-secondary-400">Minimum Deposit</p>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="bg-secondary-800/30 rounded-lg p-4 text-center">
                          <p className="text-3xl font-bold text-success-400 mb-1">
                            {pkg.premiumPackage.annualReturnRate}%
                          </p>
                          <p className="text-sm text-secondary-400">Annual Return (APY)</p>
                        </div>
                        <div className="bg-secondary-800/30 rounded-lg p-4 text-center">
                          <p className="text-3xl font-bold text-warning-400 mb-1 capitalize">
                            {pkg.premiumPackage.payoutFrequency}
                          </p>
                          <p className="text-sm text-secondary-400">Payout Frequency</p>
                        </div>
                      </div>
                      <div className="bg-gradient-to-r from-warning-500/20 to-orange-500/20 rounded-lg p-4 border border-warning-500/30">
                        <p className="text-sm text-secondary-300 mb-2">Estimated Monthly Income:</p>
                        <p className="text-3xl font-bold text-warning-400">
                          ~{((pkg.premiumPackage.minimumDeposit * pkg.premiumPackage.annualReturnRate) / 100 / 12).toFixed(2)} USDT.z
                        </p>
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Sidebar */}
            <div className="space-y-6">
              {/* Purchase Card */}
              <div className="card p-6">
                <h3 className="text-lg font-bold text-white mb-4">Purchase Package</h3>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setShowPurchaseModal(true)}
                  className="btn btn-primary w-full mb-4"
                >
                      <DollarSign className="w-5 h-5 mr-2" />
                  Purchase with Blockchain
                </motion.button>
                <p className="text-xs text-secondary-400 text-center">
                  Pay using your non-custodial wallet
                </p>
              </div>

              {/* Benefits */}
              <div className="card p-6">
                <h3 className="text-lg font-bold text-white mb-4 flex items-center">
                  <Target className="w-5 h-5 mr-2 text-primary-400" />
                  Key Benefits
                </h3>
                <ul className="space-y-3 text-sm">
                  <li className="flex items-start space-x-2">
                    <CheckCircle className="w-4 h-4 text-success-400 mt-0.5 flex-shrink-0" />
                    <span className="text-secondary-300">Automated reward distribution</span>
                  </li>
                  <li className="flex items-start space-x-2">
                    <CheckCircle className="w-4 h-4 text-success-400 mt-0.5 flex-shrink-0" />
                    <span className="text-secondary-300">Real-time mining simulation</span>
                  </li>
                  <li className="flex items-start space-x-2">
                    <CheckCircle className="w-4 h-4 text-success-400 mt-0.5 flex-shrink-0" />
                    <span className="text-secondary-300">Withdraw anytime after completion</span>
                  </li>
                  <li className="flex items-start space-x-2">
                    <CheckCircle className="w-4 h-4 text-success-400 mt-0.5 flex-shrink-0" />
                    <span className="text-secondary-300">24/7 customer support</span>
                  </li>
                </ul>
              </div>

              {/* Info */}
              <div className="card p-6 bg-blue-500/10 border-blue-500/30">
                <p className="text-sm text-secondary-300">
                  💡 <strong className="text-white">Pro Tip:</strong> Mining speed increases with each referral you bring. Reach 6 referrals for maximum speed!
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Purchase Modal */}
      <AnimatePresence>
        {showPurchaseModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="bg-secondary-900 rounded-xl p-6 max-w-2xl w-full border border-secondary-700 shadow-2xl max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-2xl font-bold text-white flex items-center gap-2">
                  <Wallet className="w-6 h-6 text-primary-400" />
                  Purchase Package
                </h3>
                <button
                  onClick={() => {
                    setShowPurchaseModal(false);
                    setSelectedNetwork('ethereum');
                    setSelectedToken('usdt');
                    setAdminAddress('');
                    setSelectedUserWallet('');
                    setSelectedAsset(null);
                    setUserAssets([]);
                  }}
                  className="text-secondary-400 hover:text-white transition-colors"
                >
                  <ArrowLeft className="w-6 h-6" />
                </button>
              </div>

              {/* Package Summary */}
              <div className="bg-secondary-800/50 rounded-lg p-4 mb-6 border border-secondary-700">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-secondary-400 text-sm">Package</p>
                    <p className="text-white font-semibold">{pkg?.name}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-secondary-400 text-sm">Amount</p>
                    <p className="text-white font-bold text-xl">${parseFloat(pkg?.price || 0).toFixed(2)}</p>
                  </div>
                </div>
              </div>

              {/* Payment Method Selection */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-white mb-3">
                  Payment Method
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setPaymentMethod('balance')}
                    className={`p-4 rounded-lg border-2 transition-all ${
                      paymentMethod === 'balance'
                        ? 'border-primary-500 bg-primary-500/20'
                        : 'border-secondary-700 bg-secondary-800 hover:border-secondary-600'
                    }`}
                  >
                    <div className="text-center">
                      <DollarSign className={`w-6 h-6 mx-auto mb-2 ${
                        paymentMethod === 'balance' ? 'text-primary-400' : 'text-secondary-400'
                      }`} />
                      <p className={`font-semibold ${
                        paymentMethod === 'balance' ? 'text-white' : 'text-secondary-300'
                      }`}>
                        Balance
                      </p>
                      <p className="text-xs text-secondary-400 mt-1">
                        Use account balance
                      </p>
                      {user && (
                        <p className="text-xs text-primary-400 mt-1">
                          ${parseFloat(String(user.balance || 0)).toFixed(2)} available
                        </p>
                      )}
                    </div>
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setPaymentMethod('blockchain')}
                    className={`p-4 rounded-lg border-2 transition-all ${
                      paymentMethod === 'blockchain'
                        ? 'border-primary-500 bg-primary-500/20'
                        : 'border-secondary-700 bg-secondary-800 hover:border-secondary-600'
                    }`}
                  >
                    <div className="text-center">
                      <Wallet className={`w-6 h-6 mx-auto mb-2 ${
                        paymentMethod === 'blockchain' ? 'text-primary-400' : 'text-secondary-400'
                      }`} />
                      <p className={`font-semibold ${
                        paymentMethod === 'blockchain' ? 'text-white' : 'text-secondary-300'
                      }`}>
                        Blockchain
                      </p>
                      <p className="text-xs text-secondary-400 mt-1">
                        Pay with wallet
                      </p>
                    </div>
                  </motion.button>
                </div>
              </div>

              {/* Your Assets Section - Only show for blockchain payment */}
              {paymentMethod === 'blockchain' && (
              <div className="mb-6">
                <label className="block text-sm font-medium text-white mb-3 flex items-center gap-2">
                  <Wallet className="w-4 h-4" />
                  Select Your Asset
                </label>
                {loadingAssets ? (
                  <div className="p-6 bg-secondary-800/50 rounded-lg border border-secondary-700 flex items-center justify-center">
                    <Loader2 className="w-6 h-6 text-primary-400 animate-spin" />
                    <span className="ml-2 text-secondary-300">Loading your assets...</span>
                  </div>
                ) : userAssets.length > 0 ? (
                  <div className="grid grid-cols-1 gap-3">
                    {userAssets.map((asset, index) => {
                      const isSelected = selectedAsset?.network === asset.network && selectedAsset?.token === asset.token;
                      const isSufficient = asset.balance >= parseFloat(pkg?.price || 0);
                      return (
                        <motion.button
                          key={`${asset.network}-${asset.token}-${index}`}
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={() => handleAssetSelect(asset)}
                          disabled={!isSufficient}
                          className={`p-4 rounded-lg border-2 transition-all text-left ${
                            isSelected
                              ? 'border-primary-500 bg-primary-500/20'
                              : isSufficient
                              ? 'border-secondary-700 bg-secondary-800 hover:border-secondary-600'
                              : 'border-secondary-800 bg-secondary-900/50 opacity-50 cursor-not-allowed'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
                                isSelected ? 'bg-primary-500/30' : 'bg-secondary-700'
                              }`}>
                                <Wallet className={`w-6 h-6 ${isSelected ? 'text-primary-400' : 'text-secondary-400'}`} />
                              </div>
                              <div>
                                <p className="font-semibold text-white capitalize">
                                  {asset.network} - {asset.symbol}
                                </p>
                                <p className="text-sm text-secondary-400">
                                  {asset.balance.toFixed(4)} {asset.symbol}
                                </p>
                              </div>
                            </div>
                            <div className="text-right">
                              {isSelected && (
                                <CheckCircle className="w-6 h-6 text-primary-400" />
                              )}
                              {!isSufficient && (
                                <p className="text-xs text-red-400">Insufficient</p>
                              )}
                            </div>
                          </div>
                        </motion.button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="p-6 bg-secondary-800/50 rounded-lg border border-secondary-700 text-center">
                    <p className="text-secondary-400 mb-2">No assets found</p>
                    <p className="text-xs text-secondary-500">Please add funds to your wallet first</p>
                  </div>
                )}
              </div>
              )}

              {/* Balance Payment Info */}
              {paymentMethod === 'balance' && (
                <div className="mb-6 p-4 bg-primary-500/10 border border-primary-500/30 rounded-lg">
                  <div className="flex items-center gap-3 mb-2">
                    <DollarSign className="w-5 h-5 text-primary-400" />
                    <p className="text-primary-400 font-semibold">Using Account Balance</p>
                  </div>
                  {user && (
                    <>
                      <p className="text-white text-lg font-bold">
                        ${parseFloat(String(user.balance || 0)).toFixed(2)} available
                      </p>
                      <p className="text-sm text-secondary-400 mt-1">
                        Amount to pay: ${parseFloat(String(pkg?.price || 0)).toFixed(2)}
                      </p>
                      {parseFloat(String(user.balance || 0)) < parseFloat(String(pkg?.price || 0)) && (
                        <p className="text-sm text-red-400 mt-2">
                          ⚠️ Insufficient balance. Please deposit funds first.
                        </p>
                      )}
                    </>
                  )}
                </div>
              )}

              {/* Selected Asset Info - Only for blockchain */}
              {paymentMethod === 'blockchain' && selectedAsset && (
                <div className="mb-6 p-4 bg-primary-500/10 border border-primary-500/30 rounded-lg">
                  <p className="text-sm text-primary-400 mb-1">Selected Asset</p>
                  <p className="text-white font-semibold capitalize">
                    {selectedAsset.network} - {selectedAsset.symbol}
                  </p>
                  <p className="text-sm text-secondary-400">
                    Balance: {selectedAsset.balance.toFixed(4)} {selectedAsset.symbol}
                  </p>
                </div>
              )}

              {/* Auto-selected Network and Token Info (Read-only) - Only for blockchain */}
              {paymentMethod === 'blockchain' && selectedAsset && (
                <div className="mb-6 grid grid-cols-2 gap-4">
                  <div className="p-3 bg-secondary-800/50 rounded-lg border border-secondary-700">
                    <p className="text-xs text-secondary-400 mb-1">Network</p>
                    <p className="text-white font-semibold capitalize">{selectedAsset.network}</p>
                  </div>
                  <div className="p-3 bg-secondary-800/50 rounded-lg border border-secondary-700">
                    <p className="text-xs text-secondary-400 mb-1">Token Type</p>
                    <p className="text-white font-semibold uppercase">{selectedAsset.symbol}</p>
                  </div>
                </div>
              )}

              {/* User Wallet Selection - Only for blockchain */}
              {paymentMethod === 'blockchain' && userWallets.length > 0 && (
                <div className="mb-6">
                  <label className="block text-sm font-medium text-white mb-2">
                    Your Wallet Address ({selectedNetwork})
                  </label>
                  <select
                    value={selectedUserWallet}
                    onChange={(e) => setSelectedUserWallet(e.target.value)}
                    className="w-full p-3 bg-secondary-800 border border-secondary-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-primary-500"
                  >
                    {userWallets.map((wallet, idx) => (
                      <option key={idx} value={wallet.address}>
                        {wallet.address.substring(0, 10)}...{wallet.address.slice(-8)} {wallet.is_primary ? '(Primary)' : ''}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* No Wallet Warning - Only for blockchain and when no asset selected */}
              {paymentMethod === 'blockchain' && userWallets.length === 0 && !selectedAsset && (
                <div className="mb-6 p-4 bg-yellow-500/10 border border-yellow-500/30 rounded-lg">
                  <div className="flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 text-yellow-500 flex-shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <p className="text-yellow-500 font-semibold text-sm mb-1">No Wallet Found</p>
                      <p className="text-yellow-400 text-xs mb-3">
                        You don't have a wallet for {selectedNetwork} network. Create one now or use Balance payment method.
                      </p>
                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={async () => {
                          try {
                            setLoadingAdminAddress(true);
                            const response = await walletService.generateWallet(selectedNetwork);
                            if (response.success) {
                              toast.success(`${selectedNetwork.toUpperCase()} wallet created successfully!`);
                              // Reload wallets
                              await loadUserWallets();
                              // Reload assets to show the new wallet
                              await loadUserAssets();
                            } else {
                              // Check if wallet already exists
                              if (response.message?.includes('already exists')) {
                                toast.success('Wallet already exists! Loading...');
                                await loadUserWallets();
                                await loadUserAssets();
                              } else {
                                toast.error(response.message || 'Failed to create wallet');
                              }
                            }
                          } catch (error: any) {
                            const errorMsg = error.response?.data?.message || error.message || 'Failed to create wallet';
                            // If wallet already exists, just reload
                            if (errorMsg.includes('already exists') || error.response?.status === 400) {
                              toast.success('Wallet already exists! Loading...');
                              await loadUserWallets();
                              await loadUserAssets();
                            } else {
                              toast.error(errorMsg);
                            }
                            console.error('Create wallet error:', error);
                          } finally {
                            setLoadingAdminAddress(false);
                          }
                        }}
                        disabled={loadingAdminAddress}
                        className="w-full px-4 py-2 bg-primary-500 text-white rounded-lg font-medium hover:bg-primary-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                      >
                        {loadingAdminAddress ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            Creating Wallet...
                          </>
                        ) : (
                          <>
                            <Plus className="w-4 h-4" />
                            Create {selectedNetwork.toUpperCase()} Wallet
                          </>
                        )}
                      </motion.button>
                    </div>
                  </div>
                </div>
              )}

              {/* Admin Wallet Address - Only for blockchain */}
              {paymentMethod === 'blockchain' && selectedNetwork && selectedToken && (
                <div className="mb-6">
                  <label className="block text-sm font-medium text-white mb-2 flex items-center gap-2">
                    <Wallet className="w-4 h-4" />
                    Admin Wallet Address (Send To)
                  </label>
                  {loadingAdminAddress ? (
                    <div className="p-4 bg-secondary-800 border border-secondary-700 rounded-lg flex items-center justify-center">
                      <Loader2 className="w-5 h-5 text-primary-400 animate-spin" />
                    </div>
                  ) : adminAddress ? (
                    <div className="p-4 bg-secondary-800 border border-secondary-700 rounded-lg">
                      <div className="flex items-center justify-between gap-3">
                        <p className="text-white font-mono text-sm break-all flex-1">
                          {adminAddress}
                        </p>
                        <button
                          onClick={() => copyToClipboard(adminAddress)}
                          className="p-2 hover:bg-secondary-700 rounded-lg transition-colors flex-shrink-0"
                        >
                          {copied ? (
                            <CheckCircle className="w-5 h-5 text-green-400" />
                          ) : (
                            <Copy className="w-5 h-5 text-secondary-400" />
                          )}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="p-4 bg-red-500/10 border border-red-500/30 rounded-lg">
                      <p className="text-red-400 text-sm">
                        Admin wallet address not configured for this network. Please contact support.
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* Instructions - Different for balance vs blockchain */}
              {paymentMethod === 'balance' ? (
                <div className="mb-6 p-4 bg-blue-500/10 border border-blue-500/30 rounded-lg">
                  <div className="flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 text-blue-400 flex-shrink-0 mt-0.5" />
                    <div className="text-sm text-blue-300">
                      <p className="font-semibold mb-1">Instructions:</p>
                      <ol className="list-decimal list-inside space-y-1 text-xs">
                        <li>Confirm the package details above</li>
                        <li>Ensure you have sufficient balance (${parseFloat(pkg?.price || 0).toFixed(2)})</li>
                        <li>Click "Confirm Purchase" below</li>
                        <li>Wait for admin approval (you'll receive a notification)</li>
                      </ol>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="mb-6 p-4 bg-blue-500/10 border border-blue-500/30 rounded-lg">
                  <div className="flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 text-blue-400 flex-shrink-0 mt-0.5" />
                    <div className="text-sm text-blue-300">
                      <p className="font-semibold mb-1">Instructions:</p>
                      <ol className="list-decimal list-inside space-y-1 text-xs">
                        <li>Select your network and token type</li>
                        <li>Confirm the admin wallet address above</li>
                        <li>Send {parseFloat(pkg?.price || 0).toFixed(2)} {selectedToken === 'usdt' ? 'USDT' : selectedNetwork === 'ethereum' ? 'ETH' : selectedNetwork === 'polygon' ? 'MATIC' : 'BNB'} from your wallet to the admin address</li>
                        <li>Click "Confirm Purchase" below</li>
                        <li>Wait for admin approval (you'll receive a notification)</li>
                      </ol>
                    </div>
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex gap-3">
                <button
                  onClick={() => {
                    setShowPurchaseModal(false);
                    setSelectedNetwork('ethereum');
                    setSelectedToken('usdt');
                    setAdminAddress('');
                    setSelectedUserWallet('');
                    setPaymentMethod('balance'); // Reset to balance
                  }}
                  className="flex-1 px-4 py-3 bg-secondary-800 text-white rounded-lg font-medium hover:bg-secondary-700 transition-colors"
                >
                  Cancel
                </button>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handlePurchase}
                  disabled={
                    purchasing || 
                    (paymentMethod === 'blockchain' && (!adminAddress || (!selectedUserWallet && !selectedAsset?.address))) ||
                    (paymentMethod === 'balance' && (!user || !user.balance || parseFloat(String(user.balance || 0)) < parseFloat(String(pkg?.price || 0))))
                  }
                  className="flex-1 px-4 py-3 bg-primary-500 text-white rounded-lg font-medium hover:bg-primary-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {purchasing ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Processing...
                    </>
                  ) : (
                    <>
                      <CheckCircle className="w-5 h-5" />
                      Confirm Purchase
                    </>
                  )}
                </motion.button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </DashboardLayout>
  );
}
