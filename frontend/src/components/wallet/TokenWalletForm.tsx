'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Wallet, Check, AlertCircle, Copy, ExternalLink } from 'lucide-react';
import toast from 'react-hot-toast';

interface TokenWalletFormProps {
  onSave?: () => void;
}

export function TokenWalletForm({ onSave }: TokenWalletFormProps) {
  const [usdtzAddress, setUsdtzAddress] = useState('');
  const [btcbscAddress, setBtcbscAddress] = useState('');
  const [saving, setSaving] = useState(false);

  const validateAddress = (address: string): boolean => {
    // Basic Ethereum/BSC address validation (0x + 40 hex characters)
    const regex = /^0x[a-fA-F0-9]{40}$/;
    return regex.test(address);
  };

  const handleSave = async () => {
    // Validate addresses
    if (!usdtzAddress || !validateAddress(usdtzAddress)) {
      toast.error('Please enter a valid USDT.z wallet address');
      return;
    }

    if (!btcbscAddress || !validateAddress(btcbscAddress)) {
      toast.error('Please enter a valid BTCBSC wallet address');
      return;
    }

    try {
      setSaving(true);

      // TODO: API call to save wallet addresses
      const response = await fetch('/api/v1/wallet/add-token-addresses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          usdtzAddress,
          btcbscAddress
        })
      });

      if (response.ok) {
        toast.success('Wallet addresses saved successfully!');
        onSave?.();
      } else {
        throw new Error('Failed to save addresses');
      }
    } catch (error) {
      toast.error('Failed to save wallet addresses');
      console.error(error);
    } finally {
      setSaving(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success('Copied to clipboard!');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="text-center">
        <div className="w-16 h-16 bg-primary-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
          <Wallet className="w-8 h-8 text-primary-400" />
        </div>
        <h2 className="text-2xl font-bold text-white mb-2">Add Token Wallet Addresses</h2>
        <p className="text-secondary-300">
          Add your wallet addresses to receive USDT.z and BTCBSC rewards
        </p>
      </div>

      {/* Warning */}
      <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4">
        <div className="flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
          <div className="text-sm text-amber-300">
            <p className="font-semibold mb-1">⚠️ Important Warning</p>
            <p>Double-check your wallet addresses before saving. Incorrect addresses may result in permanent loss of funds. BlockDigit is not responsible for any mistakes.</p>
          </div>
        </div>
      </div>

      {/* USDT.z Address */}
      <div className="space-y-2">
        <label className="block text-sm font-medium text-white">
          USDT.z Wallet Address
          <span className="text-red-400 ml-1">*</span>
        </label>
        <div className="relative">
          <input
            type="text"
            value={usdtzAddress}
            onChange={(e) => setUsdtzAddress(e.target.value)}
            placeholder="0x..."
            className={`w-full px-4 py-3 bg-secondary-800 border rounded-xl text-white placeholder-secondary-400 focus:outline-none focus:ring-2 transition-all ${
              usdtzAddress && !validateAddress(usdtzAddress)
                ? 'border-red-500 focus:ring-red-500/50'
                : 'border-secondary-700 focus:ring-primary-500/50'
            }`}
          />
          {usdtzAddress && validateAddress(usdtzAddress) && (
            <div className="absolute right-3 top-1/2 -translate-y-1/2">
              <Check className="w-5 h-5 text-success-400" />
            </div>
          )}
        </div>
        <div className="flex items-center justify-between text-xs">
          <span className="text-secondary-400">Network: Ethereum / BSC / Polygon</span>
          {usdtzAddress && !validateAddress(usdtzAddress) && (
            <span className="text-red-400">Invalid address format</span>
          )}
        </div>
      </div>

      {/* BTCBSC Address */}
      <div className="space-y-2">
        <label className="block text-sm font-medium text-white">
          BTCBSC Wallet Address
          <span className="text-red-400 ml-1">*</span>
        </label>
        <div className="relative">
          <input
            type="text"
            value={btcbscAddress}
            onChange={(e) => setBtcbscAddress(e.target.value)}
            placeholder="0x..."
            className={`w-full px-4 py-3 bg-secondary-800 border rounded-xl text-white placeholder-secondary-400 focus:outline-none focus:ring-2 transition-all ${
              btcbscAddress && !validateAddress(btcbscAddress)
                ? 'border-red-500 focus:ring-red-500/50'
                : 'border-secondary-700 focus:ring-primary-500/50'
            }`}
          />
          {btcbscAddress && validateAddress(btcbscAddress) && (
            <div className="absolute right-3 top-1/2 -translate-y-1/2">
              <Check className="w-5 h-5 text-success-400" />
            </div>
          )}
        </div>
        <div className="flex items-center justify-between text-xs">
          <span className="text-secondary-400">Network: Binance Smart Chain (BSC)</span>
          {btcbscAddress && !validateAddress(btcbscAddress) && (
            <span className="text-red-400">Invalid address format</span>
          )}
        </div>
      </div>

      {/* Help Links */}
      <div className="bg-blue-500/10 border border-blue-500/30 rounded-xl p-4">
        <p className="text-sm text-blue-400 mb-3 font-medium">Need help getting a wallet address?</p>
        <div className="space-y-2">
          <a
            href="https://metamask.io"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 text-sm text-blue-400 hover:text-blue-300 transition-colors"
          >
            <ExternalLink className="w-4 h-4" />
            Get MetaMask Wallet
          </a>
          <a
            href="https://trustwallet.com"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 text-sm text-blue-400 hover:text-blue-300 transition-colors"
          >
            <ExternalLink className="w-4 h-4" />
            Get Trust Wallet
          </a>
        </div>
      </div>

      {/* Save Button */}
      <motion.button
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        onClick={handleSave}
        disabled={saving || !usdtzAddress || !btcbscAddress || !validateAddress(usdtzAddress) || !validateAddress(btcbscAddress)}
        className="w-full py-4 bg-gradient-to-r from-primary-500 to-purple-500 hover:from-primary-600 hover:to-purple-600 disabled:from-secondary-700 disabled:to-secondary-700 disabled:cursor-not-allowed text-white font-bold rounded-xl transition-all duration-300 shadow-lg"
      >
        {saving ? 'Saving...' : 'Save Wallet Addresses'}
      </motion.button>

      {/* Security Note */}
      <div className="text-center">
        <p className="text-xs text-secondary-400">
          🔒 Your wallet addresses are encrypted and stored securely
        </p>
      </div>
    </div>
  );
}
