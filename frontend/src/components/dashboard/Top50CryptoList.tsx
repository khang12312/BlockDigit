'use client';

import { useState, useEffect } from 'react';
import axios from 'axios';
import { buildApiPath } from '@/config/env';
import { motion } from 'framer-motion';
import { Search, TrendingUp, TrendingDown, BarChart3 } from 'lucide-react';

interface Cryptocurrency {
  id: number;
  name: string;
  symbol: string;
  rank: number;
  price: number;
  percentChange24h: number;
  percentChange7d: number;
  marketCap: number;
  volume24h: number;
}

export default function Top50CryptoList() {
  const [cryptos, setCryptos] = useState<Cryptocurrency[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchAllCoins();
    // Refresh every 5 minutes
    const interval = setInterval(fetchAllCoins, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  const fetchAllCoins = async () => {
    try {
      setLoading(true);
      // Fetch all coins with a large limit (up to 5000 from CoinMarketCap)
      const response = await axios.get(buildApiPath('/pricing/coins'), {
        params: {
          start: 1,
          limit: 5000 // Maximum limit to get all coins
        }
      });
      
      if (response.data.success && response.data.data) {
        // Transform the data to match our interface
        const coins = response.data.data.map((coin: any) => ({
          id: coin.id,
          name: coin.name,
          symbol: coin.symbol,
          rank: coin.rank,
          price: coin.price || 0,
          percentChange24h: coin.change24h || 0,
          percentChange7d: coin.change7d || 0,
          marketCap: coin.marketCap || 0,
          volume24h: coin.volume24h || 0
        }));
        
        setCryptos(coins);
        setError(null);
      }
    } catch (err: any) {
      // If error, don't set error state silently - just log
      setError(null);
      // Try to continue with empty array
      setCryptos([]);
    } finally {
      setLoading(false);
    }
  };

  const filteredCryptos = cryptos.filter(crypto =>
    crypto.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    crypto.symbol.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div className="card p-4">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-gray-900 dark:text-white font-semibold text-lg">All Cryptocurrencies</h2>
        </div>
        <div className="animate-pulse space-y-3">
          {[...Array(10)].map((_, i) => (
            <div key={i} className="flex justify-between items-center p-3 rounded-xl bg-gray-100/50 dark:bg-white/5">
              <div className="flex-1">
                <div className="h-4 bg-gray-200 dark:bg-white/10 rounded w-1/4 mb-2"></div>
                <div className="h-3 bg-gray-200 dark:bg-white/10 rounded w-1/6"></div>
              </div>
              <div className="text-right">
                <div className="h-4 bg-gray-200 dark:bg-white/10 rounded w-20 mb-2"></div>
                <div className="h-3 bg-gray-200 dark:bg-white/10 rounded w-16"></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="card p-4">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-gray-900 dark:text-white font-semibold text-lg">All Cryptocurrencies</h2>
        </div>
        <div className="text-center py-8">
          <p className="text-red-500 dark:text-red-400 mb-4">{error}</p>
        <button
            onClick={fetchAllCoins}
            className="px-4 py-2 bg-[#0EA5E9] text-white rounded-xl hover:bg-[#3B82F6] transition-colors"
        >
          Retry
        </button>
        </div>
      </div>
    );
  }

  return (
    <div className="card p-4">
      {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-[#0EA5E9]" />
            <h2 className="text-gray-900 dark:text-white font-semibold text-lg">All Cryptocurrencies</h2>
          </div>
          <span className="text-xs text-gray-500 dark:text-gray-400">{cryptos.length} coins</span>
        </div>

      {/* Search */}
      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input
          type="text"
          placeholder="Search cryptocurrency..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pl-10 pr-4 py-2 rounded-xl bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#0EA5E9]/50 transition-all"
        />
      </div>

      {/* Crypto List */}
      <div className="max-h-[600px] overflow-y-auto space-y-2">
        {filteredCryptos.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-gray-600 dark:text-gray-400 text-sm">No cryptocurrencies found</p>
            {searchTerm && (
              <p className="text-gray-500 dark:text-gray-500 text-xs mt-1">
                No results for "{searchTerm}"
              </p>
            )}
          </div>
        ) : (
          filteredCryptos.map((crypto, index) => (
            <motion.div
                key={crypto.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.02 }}
              className="flex justify-between items-center p-3 rounded-xl bg-gray-50/50 dark:bg-white/5 border border-gray-200 dark:border-white/5 hover:border-gray-300 dark:hover:border-white/10 transition-all cursor-pointer group"
              >
              <div className="flex items-center gap-3 flex-1 min-w-0">
                {/* Rank */}
                <div className="flex-shrink-0 w-8 text-center">
                  <span className="text-sm font-semibold text-gray-500 dark:text-gray-400">
                      #{crypto.rank}
                  </span>
                </div>
                
                {/* Coin Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-gray-900 dark:text-white font-semibold text-sm truncate">
                      {crypto.name}
                    </h3>
                    <span className="text-xs text-gray-500 dark:text-gray-400 uppercase">
                      {crypto.symbol}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 mt-1">
                    <p className="text-xs text-gray-600 dark:text-gray-400">
                      MCap: ${(crypto.marketCap / 1e9).toFixed(2)}B
                    </p>
                    {crypto.percentChange7d !== undefined && (
                      <p className={`text-xs flex items-center gap-1 ${
                        crypto.percentChange7d >= 0
                          ? 'text-green-500 dark:text-green-400'
                          : 'text-red-500 dark:text-red-400'
                      }`}>
                        7d: {crypto.percentChange7d >= 0 ? '+' : ''}{crypto.percentChange7d.toFixed(2)}%
                      </p>
                    )}
                    </div>
                  </div>
                </div>

              {/* Price & Change */}
              <div className="text-right flex-shrink-0 ml-4">
                <div className="text-sm font-bold text-gray-900 dark:text-white">
                    ${crypto.price.toLocaleString('en-US', {
                    minimumFractionDigits: crypto.price < 1 ? 6 : 2,
                    maximumFractionDigits: crypto.price < 1 ? 8 : 2
                    })}
                  </div>
                <div className="flex items-center justify-end gap-1 mt-1">
                  {crypto.percentChange24h >= 0 ? (
                    <TrendingUp className="w-3.5 h-3.5 text-green-500 dark:text-green-400" />
                  ) : (
                    <TrendingDown className="w-3.5 h-3.5 text-red-500 dark:text-red-400" />
                  )}
                    <span
                    className={`text-xs font-semibold ${
                        crypto.percentChange24h >= 0
                        ? 'text-green-500 dark:text-green-400'
                        : 'text-red-500 dark:text-red-400'
                      }`}
                    >
                    {crypto.percentChange24h >= 0 ? '+' : ''}{crypto.percentChange24h.toFixed(2)}%
                    </span>
                </div>
              </div>
            </motion.div>
          ))
        )}
      </div>

      {/* Footer */}
      {filteredCryptos.length > 0 && (
        <div className="mt-4 pt-4 border-t border-gray-200 dark:border-white/10">
          <p className="text-xs text-gray-500 dark:text-gray-400 text-center">
            Showing {filteredCryptos.length} of {cryptos.length} coins • Data updated every 5 minutes
        </p>
      </div>
      )}
    </div>
  );
}
