'use client';

import { useState, useEffect, useMemo, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { motion } from 'framer-motion';
import { Copy, RefreshCw, ArrowLeft, Check, Wallet } from 'lucide-react';
import toast from 'react-hot-toast';
import walletService from '@/lib/api/wallet';
import CoinSelector from '@/components/coins/CoinSelector';
import { CoinInfo } from '@/lib/api/coinmarketcap';

// Network configurations based on coin symbol
const getAvailableNetworks = (coinSymbol: string) => {
  const symbol = coinSymbol.toUpperCase();
  
  if (symbol === 'BTC') {
    return [
      { id: 'bitcoin', name: 'Bitcoin Network', symbol: 'BTC' },
    ];
  }
  
  if (symbol === 'USDT' || symbol === 'USDC') {
    return [
      { id: 'ethereum', name: 'Ethereum', symbol: 'ETH' },
      { id: 'polygon', name: 'Polygon', symbol: 'MATIC' },
      { id: 'bsc', name: 'BSC', symbol: 'BNB' },
    ];
  }
  
  if (symbol === 'ETH') {
    return [
      { id: 'ethereum', name: 'Ethereum', symbol: 'ETH' },
      { id: 'polygon', name: 'Polygon', symbol: 'MATIC' },
    ];
  }
  
  // Default networks for other coins
  return [
    { id: 'ethereum', name: 'Ethereum', symbol: 'ETH' },
    { id: 'polygon', name: 'Polygon', symbol: 'MATIC' },
    { id: 'bsc', name: 'BSC', symbol: 'BNB' },
  ];
};

function DepositPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [selectedCoin, setSelectedCoin] = useState<CoinInfo | null>(null);
  const [selectedNetwork, setSelectedNetwork] = useState<string>('');
  const [walletAddress, setWalletAddress] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);

  // Get coin from URL parameter if present
  useEffect(() => {
    const coinParam = searchParams.get('coin');
    if (coinParam) {
      // Coin will be selected via CoinSelector component
    }
  }, [searchParams]);

  // Get available networks for selected coin
  const availableNetworks = useMemo(() => {
    if (!selectedCoin) return [];
    return getAvailableNetworks(selectedCoin.symbol);
  }, [selectedCoin]);

  // Reset network when coin changes
  useEffect(() => {
    if (selectedCoin) {
      setSelectedNetwork('');
      setWalletAddress('');
      // Auto-select first network if available
      if (availableNetworks.length > 0) {
        setSelectedNetwork(availableNetworks[0].id);
      }
    }
  }, [selectedCoin, availableNetworks]);

  // Load wallet address when network is selected
  useEffect(() => {
    if (selectedCoin && selectedNetwork) {
    loadWalletAddress();
    }
  }, [selectedCoin, selectedNetwork]);

  const loadWalletAddress = async () => {
    if (!selectedCoin || !selectedNetwork) return;

    try {
      setIsLoading(true);
      const response = await walletService.getBalance(selectedNetwork);
      if (response.success) {
        const address = response.data?.walletAddress || response.data?.blockchain?.walletAddress || response.data?.address;
        if (address) {
          setWalletAddress(address);
        } else {
          setWalletAddress('');
        }
      }
    } catch (error) {
      console.error('Failed to load wallet:', error);
      setWalletAddress('');
    } finally {
      setIsLoading(false);
    }
  };

  const generateWallet = async () => {
    if (!selectedCoin || !selectedNetwork) {
      toast.error('Please select coin and network first');
      return;
    }

    try {
      setIsGenerating(true);
      const response = await walletService.generateWallet(selectedNetwork);
      if (response.success) {
        toast.success('Wallet generated successfully!');
        await loadWalletAddress();
      }
    } catch (error: any) {
      toast.error(error?.response?.data?.message || 'Failed to generate wallet');
    } finally {
      setIsGenerating(false);
    }
  };

  const copyAddress = async () => {
    if (!walletAddress) return;

    try {
      await navigator.clipboard.writeText(walletAddress);
      setCopied(true);
      toast.success('Address copied to clipboard!');
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      toast.error('Failed to copy address');
    }
  };

  const checkDeposits = async () => {
    if (!selectedNetwork) return;

                      try {
                        toast.loading('Checking for deposits...', { id: 'check-deposits' });
                        const response = await walletService.checkDeposits(selectedNetwork);
                        if (response.success) {
                          const { new: newCount } = response.data;
                          if (newCount > 0) {
                            toast.success(`Found ${newCount} new deposit(s)!`, { id: 'check-deposits' });
                            await loadWalletAddress();
                          } else {
                            toast.success('No new deposits found', { id: 'check-deposits' });
                          }
                        }
                      } catch (error: any) {
                        toast.error(error?.response?.data?.message || 'Failed to check deposits', { id: 'check-deposits' });
                      }
  };

  return (
    <DashboardLayout>
      <div className="max-w-2xl mx-auto p-4 md:p-6 space-y-6">
        {/* Header with Back Button */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-4"
        >
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => router.back()}
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 transition-colors"
          >
            <ArrowLeft className="w-5 h-5 text-white" />
          </motion.button>
          <h1 className="text-2xl font-bold text-white">Deposits</h1>
          </motion.div>

        {/* Main Card */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="card p-6 md:p-8 space-y-6"
          >
          {/* Coin Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-3">
              Select Coin
              </label>
            <CoinSelector
              selectedCoin={selectedCoin}
              onSelectCoin={setSelectedCoin}
              selectedNetwork={selectedNetwork}
              onSelectNetwork={setSelectedNetwork}
            />
            </div>

          {/* Network Selection - Only show if coin is selected */}
          {selectedCoin && availableNetworks.length > 0 && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              transition={{ duration: 0.3 }}
            >
              <label className="block text-sm font-medium text-gray-300 mb-3">
                Select Network
              </label>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {availableNetworks.map((network) => (
                  <motion.button
                    key={network.id}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setSelectedNetwork(network.id)}
                    className={`p-4 rounded-xl border transition-all text-left ${
                      selectedNetwork === network.id
                        ? 'bg-[#0EA5E9]/20 border-[#0EA5E9] text-white'
                        : 'bg-white/5 border-white/10 text-gray-400 hover:border-white/20'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-medium">{network.name}</span>
                      {selectedNetwork === network.id && (
                        <Check className="w-5 h-5 text-[#0EA5E9]" />
                      )}
                    </div>
                  </motion.button>
                ))}
              </div>
          </motion.div>
          )}

          {/* Wallet Address Section - Only show if both coin and network are selected */}
          {selectedCoin && selectedNetwork && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
            className="space-y-6"
          >
              {isLoading ? (
                <div className="text-center py-12">
                  <RefreshCw className="w-8 h-8 animate-spin text-[#0EA5E9] mx-auto mb-4" />
                  <p className="text-gray-400">Loading wallet address...</p>
                    </div>
              ) : walletAddress ? (
                  <>
                  {/* QR Code */}
                  <div className="flex justify-center">
                    <div className="bg-white p-4 rounded-xl">
                      <img
                        src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(walletAddress)}`}
                        alt="QR Code"
                        className="w-48 h-48"
                      />
                      <p className="text-xs text-gray-600 text-center mt-2 font-mono break-all px-2">
                        {walletAddress.slice(0, 20)}...{walletAddress.slice(-10)}
                      </p>
                    </div>
                  </div>

                  {/* Address Display */}
              <div className="space-y-2">
                    <label className="block text-sm font-medium text-gray-300">
                      Your {selectedCoin.symbol} Address
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                        value={walletAddress}
                    readOnly
                        className="flex-1 input font-mono text-sm"
                  />
                      <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={copyAddress}
                        className="p-3 rounded-xl bg-gradient-to-r from-[#0EA5E9] to-[#3B82F6] hover:shadow-lg hover:shadow-[#0EA5E9]/30 transition-all"
                      >
                        {copied ? (
                          <Check className="w-5 h-5 text-white" />
                        ) : (
                    <Copy className="w-5 h-5 text-white" />
                        )}
                      </motion.button>
                </div>
                    <p className="text-xs text-gray-500 text-center">
                      Send only {selectedCoin.symbol} ({availableNetworks.find(n => n.id === selectedNetwork)?.name}) to this address
                    </p>
              </div>

                  {/* Check Deposits Button */}
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={checkDeposits}
                    className="w-full py-3 card hover:bg-white/8 border-white/10 hover:border-[#0EA5E9]/30 text-white rounded-xl font-medium transition-all flex items-center justify-center gap-2"
                  >
                    <RefreshCw className="w-5 h-5" />
                    Check for Deposits
                  </motion.button>
                </>
              ) : (
                <div className="text-center py-12">
                  <Wallet className="w-16 h-16 text-gray-600 mx-auto mb-4" />
                  <p className="text-white mb-2">No wallet address found</p>
                  <p className="text-sm text-gray-400 mb-6">
                    Generate a wallet address to receive {selectedCoin.symbol}
                  </p>
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={generateWallet}
                    disabled={isGenerating}
                    className="px-6 py-3 bg-gradient-to-r from-[#0EA5E9] to-[#3B82F6] text-white rounded-xl font-medium transition-all disabled:opacity-50 flex items-center gap-2 mx-auto"
                  >
                    {isGenerating ? (
                      <>
                        <RefreshCw className="w-5 h-5 animate-spin" />
                        Generating...
                      </>
                    ) : (
                      <>
                        <Wallet className="w-5 h-5" />
                        Generate Wallet Address
                      </>
                    )}
                  </motion.button>
                </div>
              )}
            </motion.div>
          )}

          {/* Empty State - No coin selected */}
          {!selectedCoin && (
            <div className="text-center py-12">
              <Wallet className="w-16 h-16 text-gray-600 mx-auto mb-4" />
              <p className="text-white mb-2">Select a coin to get started</p>
              <p className="text-sm text-gray-400">
                Choose a coin above to generate a deposit address
              </p>
            </div>
          )}
          </motion.div>
      </div>
    </DashboardLayout>
  );
}

export default function DepositPage() {
  return (
    <Suspense fallback={
      <DashboardLayout>
        <div className="max-w-2xl mx-auto p-4 md:p-6">
          <div className="card p-6 text-center">
            <RefreshCw className="w-8 h-8 animate-spin text-[#0EA5E9] mx-auto mb-4" />
            <p className="text-gray-400">Loading...</p>
          </div>
        </div>
      </DashboardLayout>
    }>
      <DepositPageContent />
    </Suspense>
  );
}
