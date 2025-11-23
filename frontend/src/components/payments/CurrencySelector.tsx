'use client';

import { useState, useEffect } from 'react';
import { Search, Check } from 'lucide-react';
import { paymentsService } from '@/lib/api/payments';
import toast from 'react-hot-toast';

interface Currency {
  code: string;
  name: string;
  icon?: string;
}

interface CurrencySelectorProps {
  selectedCurrency: string;
  onCurrencySelect: (currency: string) => void;
  label?: string;
  className?: string;
}

const POPULAR_CURRENCIES = ['usdt', 'btc', 'eth', 'usdc', 'bnb'];
const CURRENCY_NAMES: { [key: string]: string } = {
  'btc': 'Bitcoin',
  'eth': 'Ethereum',
  'usdt': 'Tether (USDT)',
  'usdc': 'USD Coin',
  'bnb': 'Binance Coin',
  'ltc': 'Litecoin',
  'xrp': 'Ripple',
  'ada': 'Cardano',
  'doge': 'Dogecoin',
  'dot': 'Polkadot',
  'sol': 'Solana',
  'trx': 'TRON',
  'dai': 'Dai',
  'busd': 'Binance USD',
  'link': 'Chainlink',
  'uni': 'Uniswap',
  'matic': 'Polygon'
};

export function CurrencySelector({ 
  selectedCurrency, 
  onCurrencySelect,
  label = 'Select Currency',
  className = ''
}: CurrencySelectorProps) {
  const [currencies, setCurrencies] = useState<string[]>([]);
  const [filteredCurrencies, setFilteredCurrencies] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCurrencies();
  }, []);

  useEffect(() => {
    if (searchQuery) {
      const filtered = currencies.filter(currency =>
        currency.toLowerCase().includes(searchQuery.toLowerCase()) ||
        CURRENCY_NAMES[currency.toLowerCase()]?.toLowerCase().includes(searchQuery.toLowerCase())
      );
      setFilteredCurrencies(filtered);
    } else {
      // Show popular currencies first, then rest alphabetically
      const popular = currencies.filter(c => POPULAR_CURRENCIES.includes(c.toLowerCase()));
      const others = currencies.filter(c => !POPULAR_CURRENCIES.includes(c.toLowerCase())).sort();
      setFilteredCurrencies([...popular, ...others]);
    }
  }, [searchQuery, currencies]);

  const fetchCurrencies = async () => {
    try {
      setLoading(true);
      const response = await paymentsService.getSupportedCurrencies();
      
      if (response.success && response.data) {
        // Get supported currencies from backend
        const currencyList = response.data.currencies || [];
        setCurrencies(currencyList);
        
        // Initialize filtered with popular first
        const popular = currencyList.filter((c: string) => POPULAR_CURRENCIES.includes(c.toLowerCase()));
        const others = currencyList.filter((c: string) => !POPULAR_CURRENCIES.includes(c.toLowerCase())).sort();
        setFilteredCurrencies([...popular, ...others]);
      } else {
        // Fallback to hardcoded list if API fails
        setCurrencies([
          'btc', 'eth', 'usdt', 'usdc', 'bnb', 'ltc', 'xrp', 'ada', 'doge',
          'trx', 'dai', 'busd', 'link', 'uni', 'matic', 'dot', 'sol', 'avax'
        ]);
      }
    } catch (error) {
      console.error('Failed to fetch currencies:', error);
      toast.error('Failed to load currencies');
      
      // Fallback to hardcoded popular currencies
      setCurrencies(['btc', 'eth', 'usdt', 'usdc', 'bnb', 'ltc', 'xrp', 'ada']);
      setFilteredCurrencies(['btc', 'eth', 'usdt', 'usdc', 'bnb', 'ltc', 'xrp', 'ada']);
    } finally {
      setLoading(false);
    }
  };

  const getDisplayName = (currency: string): string => {
    return CURRENCY_NAMES[currency.toLowerCase()] || currency.toUpperCase();
  };

  const getCurrencyIcon = (currency: string): string => {
    return currency.toUpperCase().slice(0, 1);
  };

  return (
    <div className={`relative ${className}`}>
      <label className="block text-sm font-medium text-secondary-200 mb-2">
        {label}
      </label>
      
      {/* Selected Currency Button */}
      <div className="relative">
        <button
          type="button"
          onClick={() => setShowDropdown(!showDropdown)}
          className="w-full flex items-center justify-between px-4 py-3 bg-secondary-800 border border-secondary-600 rounded-lg text-white hover:bg-secondary-700 transition-colors"
          disabled={loading}
        >
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-primary-500 rounded-full flex items-center justify-center text-white font-bold text-sm">
              {getCurrencyIcon(selectedCurrency)}
            </div>
            <span className="font-medium">{getDisplayName(selectedCurrency)}</span>
            <span className="text-sm text-secondary-400">({selectedCurrency.toUpperCase()})</span>
          </div>
          <svg
            className={`w-5 h-5 text-secondary-400 transition-transform ${
              showDropdown ? 'rotate-180' : ''
            }`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </button>

        {/* Dropdown */}
        {showDropdown && (
          <div className="absolute z-50 w-full mt-2 bg-secondary-800 border border-secondary-600 rounded-lg shadow-xl max-h-96 overflow-hidden">
            {/* Search Bar */}
            <div className="p-3 border-b border-secondary-700">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-secondary-400" />
                <input
                  type="text"
                  placeholder="Search currencies..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 bg-secondary-900 border border-secondary-600 rounded-lg text-white placeholder-secondary-400 focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>
            </div>

            {/* Currencies List */}
            <div className="max-h-64 overflow-y-auto">
              {loading ? (
                <div className="p-8 text-center text-secondary-400">
                  <div className="animate-spin w-6 h-6 border-2 border-primary-500 border-t-transparent rounded-full mx-auto mb-2"></div>
                  Loading currencies...
                </div>
              ) : filteredCurrencies.length === 0 ? (
                <div className="p-8 text-center text-secondary-400">
                  No currencies found
                </div>
              ) : (
                <div className="p-2">
                  {filteredCurrencies.map((currency) => {
                    const isPopular = POPULAR_CURRENCIES.includes(currency.toLowerCase());
                    const isSelected = currency.toLowerCase() === selectedCurrency.toLowerCase();

                    return (
                      <button
                        key={currency}
                        type="button"
                        onClick={() => {
                          onCurrencySelect(currency);
                          setShowDropdown(false);
                        }}
                        className={`w-full flex items-center justify-between px-4 py-3 rounded-lg mb-1 transition-colors ${
                          isSelected
                            ? 'bg-primary-500/20 text-white'
                            : 'text-secondary-300 hover:bg-secondary-700 hover:text-white'
                        } ${isPopular ? 'border-l-2 border-primary-500' : ''}`}
                      >
                        <div className="flex items-center space-x-3">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm ${
                            isSelected ? 'bg-primary-500 text-white' : 'bg-secondary-700 text-white'
                          }`}>
                            {getCurrencyIcon(currency)}
                          </div>
                          <div className="text-left">
                            <div className="font-medium">{getDisplayName(currency)}</div>
                            <div className="text-xs text-secondary-400">{currency.toUpperCase()}</div>
                          </div>
                        </div>
                        {isSelected && <Check className="w-5 h-5 text-primary-400" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="p-3 border-t border-secondary-700 bg-secondary-900">
              <p className="text-xs text-secondary-400 text-center">
                Showing {filteredCurrencies.length} of {currencies.length} supported currencies
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Click outside to close */}
      {showDropdown && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => setShowDropdown(false)}
        />
      )}
    </div>
  );
}

