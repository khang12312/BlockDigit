'use client';

import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { motion } from 'framer-motion';
import { ArrowLeftRight, ArrowDown, RefreshCw, AlertCircle, ArrowLeft, QrCode } from 'lucide-react';
import toast from 'react-hot-toast';
import CoinSelector from '@/components/coins/CoinSelector';
import { CoinInfo } from '@/lib/api/coinmarketcap';
import { getAllPrices, formatPrice } from '@/lib/api/pricing';
import walletService from '@/lib/api/wallet';
import { QRScannerModal } from '@/components/qr/QRScannerModal';
import { useAuth } from '@/contexts/AuthContext';

export default function SwapPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading } = useAuth();
  const [fromCoin, setFromCoin] = useState<CoinInfo | null>(null);
  const [toCoin, setToCoin] = useState<CoinInfo | null>(null);
  const [fromAmount, setFromAmount] = useState('');
  const [toAmount, setToAmount] = useState('');
  const [loading, setLoading] = useState(false);
  const [prices, setPrices] = useState<Record<string, number>>({});
  const [slippage, setSlippage] = useState(0.5);
  const [isSwapping, setIsSwapping] = useState(false);
  const [showQRScanner, setShowQRScanner] = useState(false);
  const [recipientAddress, setRecipientAddress] = useState('');

  useEffect(() => {
    loadPrices();
  }, []);

  const loadPrices = async () => {
    try {
      const pricesData = await getAllPrices();
      const priceMap: Record<string, number> = {};
      Object.entries(pricesData).forEach(([key, value]) => {
        priceMap[key.toLowerCase()] = value.price || 0;
      });
      setPrices(priceMap);
    } catch (error) {
      console.error('Failed to load prices:', error);
    }
  };

  // Calculate swap amount
  useEffect(() => {
    if (fromCoin && toCoin && fromAmount && parseFloat(fromAmount) > 0) {
      const fromPrice = prices[fromCoin.symbol.toLowerCase()] || fromCoin.price;
      const toPrice = prices[toCoin.symbol.toLowerCase()] || toCoin.price;
      
      if (fromPrice > 0 && toPrice > 0) {
        const calculatedAmount = (parseFloat(fromAmount) * fromPrice) / toPrice;
        setToAmount(calculatedAmount.toFixed(6));
      }
    } else {
      setToAmount('');
    }
  }, [fromCoin, toCoin, fromAmount, prices]);

  const handleSwapCoins = () => {
    const temp = fromCoin;
    setFromCoin(toCoin);
    setToCoin(temp);
    const tempAmount = fromAmount;
    setFromAmount(toAmount);
    setToAmount(tempAmount);
  };

  const handleMaxAmount = async () => {
    if (!fromCoin) return;
    
    try {
      setLoading(true);
      // Get balance for the selected coin
      const response = await walletService.getBalance();
      if (response.success && response.data) {
        const symbol = fromCoin.symbol.toLowerCase();
        const balance = response.data.balances?.[symbol] || response.data.internal?.available || 0;
        setFromAmount(balance.toString());
      }
    } catch (error) {
      console.error('Failed to get balance:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSwap = async () => {
    if (!fromCoin || !toCoin || !fromAmount || parseFloat(fromAmount) <= 0) {
      toast.error('Please select coins and enter amount');
      return;
    }

    if (fromCoin.symbol === toCoin.symbol) {
      toast.error('Cannot swap the same coin');
      return;
    }

    try {
      setIsSwapping(true);
      // TODO: Implement actual swap API call
      // For now, just show success message
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      toast.success(`Successfully swapped ${fromAmount} ${fromCoin.symbol} for ${toAmount} ${toCoin.symbol}`);
      
      // Reset form
      setFromAmount('');
      setToAmount('');
      setFromCoin(null);
      setToCoin(null);
    } catch (error: any) {
      toast.error(error?.response?.data?.message || 'Swap failed');
    } finally {
      setIsSwapping(false);
    }
  };

  const exchangeRate = useMemo(() => {
    if (!fromCoin || !toCoin) return null;
    const fromPrice = prices[fromCoin.symbol.toLowerCase()] || fromCoin.price;
    const toPrice = prices[toCoin.symbol.toLowerCase()] || toCoin.price;
    if (fromPrice > 0 && toPrice > 0) {
      return (fromPrice / toPrice).toFixed(6);
    }
    return null;
  }, [fromCoin, toCoin, prices]);

  return (
    <>
      {/* QR Scanner Button - Upper Left (Only visible when logged in) */}
      {!isLoading && isAuthenticated && (
        <motion.button
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          onClick={() => {
            setShowQRScanner(true);
          }}
          className="fixed top-4 left-20 z-50 w-12 h-12 rounded-full bg-gray-100/90 dark:bg-white/5 backdrop-blur-xl border border-gray-300 dark:border-white/10 hover:bg-gray-200 dark:hover:bg-white/10 transition-all duration-200 flex items-center justify-center shadow-lg hover:shadow-xl group"
          title="Scan QR Code"
          aria-label="Scan QR Code"
          type="button"
        >
          <div className="relative">
            <QrCode className="w-5 h-5 text-blue-400 group-hover:text-blue-300 transition-colors" strokeWidth={2} />
          </div>
          <motion.div
            className="absolute inset-0 rounded-full pointer-events-none bg-blue-400/20"
            animate={{
              opacity: [0, 0.5, 0],
              scale: [0.8, 1.2, 0.8]
            }}
            transition={{
              duration: 2,
              repeat: Infinity,
              ease: 'easeInOut'
            }}
          />
        </motion.button>
      )}

      <DashboardLayout>
        <div className="max-w-2xl mx-auto p-4 md:p-6 space-y-6 relative overflow-visible">

        {/* Header */}
        <div className="flex items-center justify-between mb-4 w-full gap-4 relative overflow-visible">
          <div className="flex items-center gap-4 flex-1 min-w-0">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => router.back()}
              className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 transition-colors flex-shrink-0"
            >
              <ArrowLeft className="w-5 h-5 text-white" />
            </motion.button>
            <h1 className="text-2xl font-bold text-white truncate">Swap</h1>
          </div>
        </div>

        {/* Swap Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="card p-6 md:p-8 space-y-6"
        >
          {/* From Coin */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-3">
              From
            </label>
            <div className="space-y-3">
              <CoinSelector
                selectedCoin={fromCoin}
                onSelectCoin={setFromCoin}
              />
              {fromCoin && (
                <div className="relative">
                  <input
                    type="number"
                    value={fromAmount}
                    onChange={(e) => setFromAmount(e.target.value)}
                    placeholder="0.00"
                    className="w-full input text-2xl font-bold pr-20"
                  />
                  <button
                    onClick={handleMaxAmount}
                    disabled={loading}
                    className="absolute right-3 top-1/2 -translate-y-1/2 px-3 py-1.5 bg-[#0EA5E9]/20 hover:bg-[#0EA5E9]/30 text-[#0EA5E9] rounded-xl text-sm font-medium transition-colors disabled:opacity-50"
                  >
                    MAX
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Swap Button */}
          <div className="flex justify-center -my-2">
            <motion.button
              whileHover={{ scale: 1.1, rotate: 180 }}
              whileTap={{ scale: 0.9 }}
              onClick={handleSwapCoins}
              className="w-12 h-12 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center shadow-lg shadow-purple-500/30 hover:shadow-purple-500/50 transition-all border-2 border-white/10"
            >
              <ArrowDown className="w-6 h-6 text-white" />
            </motion.button>
          </div>

          {/* To Coin */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-3">
              To
            </label>
            <div className="space-y-3">
              <CoinSelector
                selectedCoin={toCoin}
                onSelectCoin={setToCoin}
              />
              {toCoin && (
                <input
                  type="text"
                  value={toAmount || '0.00'}
                  readOnly
                  className="w-full input text-2xl font-bold"
                />
              )}
            </div>
          </div>

          {/* Recipient Address (for sending) */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Recipient Address (Optional)
            </label>
            <div className="relative">
              <input
                type="text"
                value={recipientAddress}
                onChange={(e) => setRecipientAddress(e.target.value)}
                placeholder="Enter address or scan QR code"
                className="w-full input font-mono text-sm pr-12"
              />
              <button
                onClick={() => setShowQRScanner(true)}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-lg bg-[#0EA5E9]/20 hover:bg-[#0EA5E9]/30 text-[#0EA5E9] transition-colors"
                title="Scan QR Code"
              >
                <QrCode className="w-4 h-4" />
              </button>
            </div>
            {recipientAddress && (
              <p className="text-xs text-gray-500 mt-1">
                Address: {recipientAddress.slice(0, 10)}...{recipientAddress.slice(-8)}
              </p>
            )}
          </div>

          {/* Exchange Rate */}
          {fromCoin && toCoin && exchangeRate && (
            <div className="p-4 bg-white/5 rounded-xl border border-white/10">
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-400">Exchange Rate</span>
                <span className="text-white font-semibold">
                  1 {fromCoin.symbol} = {exchangeRate} {toCoin.symbol}
                </span>
              </div>
            </div>
          )}

          {/* Slippage Tolerance */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Slippage Tolerance: {slippage}%
            </label>
            <div className="flex gap-2">
              {[0.1, 0.5, 1.0, 3.0].map((value) => (
                <button
                  key={value}
                  onClick={() => setSlippage(value)}
                  className={`flex-1 py-2 rounded-xl text-sm font-medium transition-all ${
                    slippage === value
                      ? 'bg-[#0EA5E9]/20 border border-[#0EA5E9] text-[#0EA5E9]'
                      : 'bg-white/5 border border-white/10 text-gray-400 hover:border-white/20'
                  }`}
                >
                  {value}%
                </button>
              ))}
            </div>
          </div>

          {/* Swap Button */}
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={handleSwap}
            disabled={!fromCoin || !toCoin || !fromAmount || isSwapping}
            className="w-full py-4 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-xl font-semibold shadow-lg shadow-purple-500/30 hover:shadow-xl hover:shadow-purple-500/40 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {isSwapping ? (
              <>
                <RefreshCw className="w-5 h-5 animate-spin" />
                Swapping...
              </>
            ) : (
              <>
                <ArrowLeftRight className="w-5 h-5" />
                Swap
              </>
            )}
          </motion.button>

          {/* Info */}
          <div className="p-4 bg-blue-500/10 border border-blue-500/20 rounded-xl">
            <div className="flex items-start gap-2">
              <AlertCircle className="w-5 h-5 text-blue-400 flex-shrink-0 mt-0.5" />
              <div className="text-sm text-blue-300">
                <p className="font-semibold mb-1">Swap Information</p>
                <ul className="text-xs space-y-1 text-blue-400/80">
                  <li>• Minimum swap amount: $1.00</li>
                  <li>• Network fees apply</li>
                  <li>• Swaps are processed instantly</li>
                  <li>• Slippage tolerance: {slippage}%</li>
                </ul>
              </div>
            </div>
          </div>
        </motion.div>
      </div>

        {/* QR Scanner Modal */}
        <QRScannerModal
          isOpen={showQRScanner}
          onClose={() => setShowQRScanner(false)}
          onScan={(address) => {
            setRecipientAddress(address);
            setShowQRScanner(false);
            toast.success('Address scanned successfully!');
          }}
        />
      </DashboardLayout>
    </>
  );
}

