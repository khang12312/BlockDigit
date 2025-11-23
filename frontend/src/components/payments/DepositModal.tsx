'use client';

import { useState, useEffect } from 'react';
import { X, DollarSign, Wallet, AlertCircle } from 'lucide-react';
import { CurrencySelector } from './CurrencySelector';
import { paymentsService } from '@/lib/api/payments';
import toast from 'react-hot-toast';

interface DepositModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export function DepositModal({ isOpen, onClose, onSuccess }: DepositModalProps) {
  const [amount, setAmount] = useState('');
  const [selectedCurrency, setSelectedCurrency] = useState('usdt');
  const [minAmount, setMinAmount] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen && selectedCurrency) {
      fetchMinimumAmount();
    }
  }, [isOpen, selectedCurrency]);

  const fetchMinimumAmount = async () => {
    try {
      const response = await paymentsService.getMinimumAmount(selectedCurrency);
      if (response.success) {
        setMinAmount(response.data.minAmount);
      }
    } catch (error) {
      console.error('Failed to get minimum amount:', error);
    }
  };

  const handleDeposit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!amount || parseFloat(amount) <= 0) {
      toast.error('Please enter a valid amount');
      return;
    }

    if (minAmount && parseFloat(amount) < minAmount) {
      toast.error(`Minimum deposit amount is ${minAmount} ${selectedCurrency.toUpperCase()}`);
      return;
    }

    try {
      setLoading(true);
      const response = await paymentsService.createDeposit({
        amount: parseFloat(amount),
        currency: selectedCurrency,
      });

      if (response.success) {
        toast.success('Deposit initiated successfully!');
        
        // Redirect or show QR code
        onSuccess?.();
        onClose();
      } else {
        toast.error(response.message || 'Failed to create deposit');
      }
    } catch (error: any) {
      console.error('Deposit error:', error);
      toast.error(error.response?.data?.message || 'Failed to create deposit');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="bg-secondary-900 rounded-2xl shadow-xl max-w-md w-full mx-4 border border-secondary-700">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-secondary-700">
          <h2 className="text-2xl font-bold text-white flex items-center">
            <DollarSign className="w-6 h-6 mr-2 text-primary-400" />
            Deposit Funds
          </h2>
          <button
            onClick={onClose}
            className="text-secondary-400 hover:text-white transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Content */}
        <form onSubmit={handleDeposit} className="p-6 space-y-6">
          {/* Currency Selection */}
          <CurrencySelector
            selectedCurrency={selectedCurrency}
            onCurrencySelect={setSelectedCurrency}
            label="Select Cryptocurrency"
          />

          {/* Amount Input */}
          <div>
            <label className="block text-sm font-medium text-secondary-200 mb-2">
              Deposit Amount
            </label>
            <div className="relative">
              <input
                type="number"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className="w-full px-4 py-3 bg-secondary-800 border border-secondary-600 rounded-lg text-white placeholder-secondary-400 focus:outline-none focus:ring-2 focus:ring-primary-500"
                required
              />
              <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                <span className="text-secondary-400">{selectedCurrency.toUpperCase()}</span>
              </div>
            </div>
            {minAmount && (
              <p className="text-xs text-secondary-400 mt-1">
                Minimum: {minAmount} {selectedCurrency.toUpperCase()}
              </p>
            )}
          </div>

          {/* Info Box */}
          <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-4">
            <div className="flex items-start">
              <AlertCircle className="w-5 h-5 text-blue-400 mr-3 mt-0.5 flex-shrink-0" />
              <div className="text-sm text-blue-300">
                <p className="font-medium mb-1">Deposit Information</p>
                <ul className="list-disc list-inside space-y-1 text-xs text-blue-400">
                  <li>Send {selectedCurrency.toUpperCase()} to the address provided</li>
                  <li>Funds will be credited within 24 hours</li>
                  <li>Network fees may apply</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex space-x-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-3 bg-secondary-800 text-white rounded-lg hover:bg-secondary-700 transition-colors font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 px-4 py-3 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Processing...' : 'Continue'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

