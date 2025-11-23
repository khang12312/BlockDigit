'use client';

import { useState, useEffect } from 'react';
import { Search, TrendingUp, TrendingDown } from 'lucide-react';
import { getSupportedCurrencies, getAllPrices, formatPrice, formatChange, getChangeColor } from '@/lib/api/pricing';
import type { CryptoCurrency, CryptoPrice } from '@/lib/api/pricing';

interface CurrencySelectorProps {
  selectedCurrency?: string;
  onSelect: (currency: string) => void;
  showPrices?: boolean;
}

export default function CurrencySelector({ 
  selectedCurrency, 
  onSelect, 
  showPrices = true 
}: CurrencySelectorProps) {
  const [currencies, setCurrencies] = useState<CryptoCurrency[]>([]);
  const [prices, setPrices] = useState<Record<string, CryptoPrice>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const [currenciesData, pricesData] = await Promise.all([
        getSupportedCurrencies(),
        showPrices ? getAllPrices() : Promise.resolve({})
      ]);
      
      setCurrencies(currenciesData);
      setPrices(pricesData);
    } catch (err) {
      console.error('Error loading currency data:', err);
      setError('Failed to load currency data');
    } finally {
      setLoading(false);
    }
  };

  const filteredCurrencies = currencies.filter(currency => 
    currency.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    currency.symbol.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-lg">
        <p className="text-red-400 text-sm">{error}</p>
        <button 
          onClick={loadData}
          className="mt-2 text-sm text-primary-400 hover:text-primary-300"
        >
          Try again
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-secondary-400" />
        <input
          type="text"
          placeholder="Search currencies..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="input pl-10"
        />
      </div>

      {/* Currency List */}
      <div className="max-h-96 overflow-y-auto space-y-2">
        {filteredCurrencies.length === 0 ? (
          <p className="text-center text-secondary-400 py-4">No currencies found</p>
        ) : (
          filteredCurrencies.map((currency) => {
            const price = prices[currency.symbol.toLowerCase()];
            const isSelected = selectedCurrency?.toLowerCase() === currency.symbol.toLowerCase();

            return (
              <button
                key={currency.symbol}
                onClick={() => onSelect(currency.symbol)}
                className={`w-full p-3 rounded-lg transition-all ${
                  isSelected
                    ? 'bg-primary-500/20 border-2 border-primary-500'
                    : 'bg-secondary-800/50 border border-secondary-700 hover:bg-secondary-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    {price && price.image ? (
                      <img src={price.image} alt={currency.name} className="w-10 h-10 rounded-full" />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary-500 to-primary-600 flex items-center justify-center text-white font-bold">
                        {currency.symbol.substring(0, 2).toUpperCase()}
                      </div>
                    )}
                    <div className="text-left">
                      <p className="font-medium text-white">{currency.symbol.toUpperCase()}</p>
                      <p className="text-sm text-secondary-400">{currency.name}</p>
                    </div>
                  </div>

                  {showPrices && price && !price.error && (
                    <div className="text-right">
                      <p className="font-medium text-white">${formatPrice(price.price)}</p>
                      <div className="flex items-center space-x-1">
                        {price.change24h > 0 ? (
                          <TrendingUp className="w-3 h-3 text-success-400" />
                        ) : price.change24h < 0 ? (
                          <TrendingDown className="w-3 h-3 text-red-400" />
                        ) : null}
                        <p className={`text-sm ${getChangeColor(price.change24h)}`}>
                          {formatChange(price.change24h)}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </button>
            );
          })
        )}
      </div>

      {/* Summary */}
      <div className="pt-4 border-t border-secondary-700">
        <p className="text-sm text-secondary-400">
          Showing {filteredCurrencies.length} of {currencies.length} supported currencies
        </p>
      </div>
    </div>
  );
}
