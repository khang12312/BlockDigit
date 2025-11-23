'use client';

import { useState, useEffect, useRef } from 'react';
import { TrendingUp, TrendingDown } from 'lucide-react';

interface TickerItem {
  symbol: string;
  price: number;
  change24h: number;
  name: string;
  image: string;
}

// Popular coins using CoinGecko IDs
const POPULAR_COINS = [
  { id: 'bitcoin', symbol: 'BTC' },
  { id: 'ethereum', symbol: 'ETH' },
  { id: 'tether', symbol: 'USDT' },
  { id: 'binancecoin', symbol: 'BNB' },
  { id: 'solana', symbol: 'SOL' },
  { id: 'cardano', symbol: 'ADA' },
  { id: 'ripple', symbol: 'XRP' },
  { id: 'polkadot', symbol: 'DOT' },
  { id: 'dogecoin', symbol: 'DOGE' },
  { id: 'matic-network', symbol: 'MATIC' },
];

// CoinGecko API endpoint (free tier, no API key needed)
const COINGECKO_API = 'https://api.coingecko.com/api/v3';

export function CryptoPriceTicker() {
  const [tickerData, setTickerData] = useState<TickerItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [failedImages, setFailedImages] = useState<Set<string>>(new Set());
  const tickerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fetchPrices = async () => {
      try {
        setIsLoading(true);
        
        const coinIds = POPULAR_COINS.map(coin => coin.id).join(',');
        
        // Fetch prices and images from CoinGecko
        // Using coins/markets endpoint to get images
        const marketsResponse = await fetch(
          `${COINGECKO_API}/coins/markets?ids=${coinIds}&vs_currency=usd&order=market_cap_desc&per_page=10&page=1&sparkline=false`
        );
        
        if (!marketsResponse.ok) {
          throw new Error('Failed to fetch prices');
        }
        
        const marketsData = await marketsResponse.json();
        
        // Create a map of coin data with images
        const coinDataMap = new Map();
        marketsData.forEach((coin: any) => {
          coinDataMap.set(coin.id, {
            price: coin.current_price,
            change24h: coin.price_change_percentage_24h || 0,
            image: coin.image,
          });
        });
        
        // Transform data for ticker with images
        const tickerItems: TickerItem[] = POPULAR_COINS
          .map((coin) => {
            const coinData = coinDataMap.get(coin.id);
            if (!coinData || !coinData.price) return null;
            
            return {
              symbol: coin.symbol,
              price: coinData.price,
              change24h: coinData.change24h,
              name: coin.id,
              image: coinData.image,
            };
          })
          .filter((item): item is TickerItem => item !== null);
        
        // Duplicate items for seamless infinite scroll
        if (tickerItems.length > 0) {
          setTickerData([...tickerItems, ...tickerItems, ...tickerItems]);
        } else {
          setTickerData(tickerItems);
        }
      } catch (error) {
        console.error('Error fetching ticker prices:', error);
        // Set fallback data with placeholder images
        setTickerData([
          { symbol: 'BTC', price: 0, change24h: 0, name: 'Bitcoin', image: 'https://assets.coingecko.com/coins/images/1/small/bitcoin.png' },
          { symbol: 'USDT', price: 0, change24h: 0, name: 'Tether', image: 'https://assets.coingecko.com/coins/images/325/small/Tether.png' },
        ]);
      } finally {
        setIsLoading(false);
      }
    };

    // Fetch immediately
    fetchPrices();

    // Refresh every 30 seconds
    const interval = setInterval(fetchPrices, 30000);

    return () => clearInterval(interval);
  }, []);

  // Format price with appropriate decimal places
  const formatPrice = (price: number): string => {
    if (price >= 1000) {
      return price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    } else if (price >= 1) {
      return price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 4 });
    } else if (price >= 0.01) {
      return price.toLocaleString('en-US', { minimumFractionDigits: 4, maximumFractionDigits: 6 });
    } else {
      return price.toLocaleString('en-US', { minimumFractionDigits: 6, maximumFractionDigits: 8 });
    }
  };

  // Format percentage change
  const formatChange = (change: number): string => {
    const sign = change >= 0 ? '+' : '';
    return `${sign}${change.toFixed(2)}%`;
  };

  if (isLoading && tickerData.length === 0) {
    return (
      <div className="bg-[#0B0F1C]/95 border-b border-white/10 py-2 overflow-hidden h-[41px]">
        <div className="flex items-center justify-center text-gray-500 text-sm">
          Loading market data...
        </div>
      </div>
    );
  }

  if (tickerData.length === 0) {
    return null;
  }

  return (
    <div className="bg-[#0B0F1C]/95 border-b border-white/10 py-2 overflow-hidden relative h-[41px]">
      <div 
        ref={tickerRef}
        className="flex items-center space-x-8 animate-scroll-horizontal"
      >
        {tickerData.map((item, index) => {
          const imageKey = `${item.symbol}-${index}`;
          const imageFailed = failedImages.has(imageKey);
          
          return (
            <div
              key={imageKey}
              className="flex items-center space-x-2 whitespace-nowrap"
            >
              {/* Coin Image */}
              <div className="relative w-5 h-5 flex-shrink-0">
                {imageFailed ? (
                  <div className="w-5 h-5 rounded-full bg-gradient-to-br from-[#0EA5E9] to-[#3B82F6] flex items-center justify-center text-white text-[10px] font-bold">
                    {item.symbol.substring(0, 2)}
                  </div>
                ) : (
                  <img
                    src={item.image}
                    alt={item.symbol}
                    className="w-5 h-5 rounded-full object-cover"
                    onError={() => {
                      setFailedImages(prev => new Set(prev).add(imageKey));
                    }}
                  />
                )}
              </div>
              <span className="text-white dark:text-white font-semibold text-sm">{item.symbol}</span>
              <span className="text-gray-400 dark:text-gray-400 text-xs">${formatPrice(item.price)}</span>
              <div
                className={`flex items-center space-x-1 text-xs font-medium ${
                  item.change24h >= 0
                    ? 'text-green-400 dark:text-green-400'
                    : 'text-red-400 dark:text-red-400'
                }`}
              >
                {item.change24h >= 0 ? (
                  <TrendingUp className="w-3 h-3" />
                ) : (
                  <TrendingDown className="w-3 h-3" />
                )}
                <span>{formatChange(item.change24h)}</span>
              </div>
            </div>
          );
        })}
      </div>
      
      {/* Gradient overlays for smooth edges */}
      <div className="absolute left-0 top-0 bottom-0 w-20 bg-gradient-to-r from-[#0B0F1C] to-transparent pointer-events-none z-10" />
      <div className="absolute right-0 top-0 bottom-0 w-20 bg-gradient-to-l from-[#0B0F1C] to-transparent pointer-events-none z-10" />
    </div>
  );
}

