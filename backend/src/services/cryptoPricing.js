const axios = require('axios');

/**
 * Cryptocurrency Pricing Service
 * Fetches real-time prices from CoinGecko API (Free tier)
 */

// Map of currency symbols to CoinGecko IDs
const CURRENCY_MAP = {
  'btc': 'bitcoin',
  'usdt': 'tether'
};

// Supported currencies list - Only Bitcoin and USDT
const SUPPORTED_CURRENCIES = ['btc', 'usdt'];

// Cache for prices (to avoid hitting API rate limits)
let priceCache = {};
let lastFetchTime = 0;
const CACHE_DURATION = 60000; // 1 minute cache

/**
 * Get CoinGecko ID from currency symbol
 */
function getCoinGeckoId(symbol) {
  const lowerSymbol = symbol.toLowerCase();
  return CURRENCY_MAP[lowerSymbol] || lowerSymbol;
}

/**
 * Fetch prices from CoinGecko Markets API (more comprehensive data)
 */
async function fetchPricesFromAPI(currencies) {
  try {
    // Use markets endpoint for richer data
    const response = await axios.get('https://api.coingecko.com/api/v3/coins/markets', {
      params: {
        vs_currency: 'usd',
        order: 'market_cap_desc',
        per_page: 250,
        page: 1,
        sparkline: false,
        price_change_percentage: '24h'
      },
      timeout: 15000,
      validateStatus: function (status) {
        return status < 500; // Don't throw for 4xx errors, only 5xx
      }
    });

    // Check if response is successful
    if (response.status !== 200 || !response.data || !Array.isArray(response.data)) {
      throw new Error(`CoinGecko API returned status ${response.status}`);
    }

    // Convert array response to object keyed by symbol
    const marketData = {};
    response.data.forEach(coin => {
      const symbol = coin.symbol.toLowerCase();
      marketData[coin.id] = {
        usd: coin.current_price,
        usd_24h_change: coin.price_change_percentage_24h,
        usd_24h_vol: coin.total_volume,
        usd_market_cap: coin.market_cap,
        high_24h: coin.high_24h,
        low_24h: coin.low_24h,
        ath: coin.ath,
        atl: coin.atl,
        circulating_supply: coin.circulating_supply,
        total_supply: coin.total_supply,
        image: coin.image
      };
    });

    return marketData;
  } catch (error) {
    // Log error but don't throw - let getPrices handle fallback
    if (error.response) {
      // API returned an error response
      throw new Error(`CoinGecko API error: ${error.response.status} ${error.response.statusText}`);
    } else if (error.request) {
      // Request was made but no response received
      throw new Error('CoinGecko API request timeout or network error');
    } else {
      // Error setting up the request
      throw new Error(`CoinGecko API error: ${error.message}`);
    }
  }
}

/**
 * Get current prices for specified currencies
 */
async function getPrices(currencies = SUPPORTED_CURRENCIES) {
  const now = Date.now();

  // Return cached data if still valid
  if (now - lastFetchTime < CACHE_DURATION && Object.keys(priceCache).length > 0) {
    return formatPricesResponse(currencies, priceCache);
  }

  try {
    // Fetch fresh data
    const apiData = await fetchPricesFromAPI(currencies);
    priceCache = apiData;
    lastFetchTime = now;

    return formatPricesResponse(currencies, apiData);
  } catch (error) {
    // If fetch fails and we have cached data, return it
    if (Object.keys(priceCache).length > 0) {
      return formatPricesResponse(currencies, priceCache);
    }
    
    // If no cache, return default prices with error flag instead of throwing
    // This prevents the API from crashing when CoinGecko is down
    const defaultPrices = {};
    currencies.forEach(symbol => {
      defaultPrices[symbol.toLowerCase()] = {
        symbol: symbol.toUpperCase(),
        price: 0,
        change24h: 0,
        volume24h: 0,
        marketCap: 0,
        high24h: 0,
        low24h: 0,
        ath: 0,
        atl: 0,
        circulatingSupply: 0,
        totalSupply: 0,
        image: null,
        lastUpdated: new Date().toISOString(),
        error: 'Price data temporarily unavailable'
      };
    });
    
    return defaultPrices;
  }
}

/**
 * Format prices response with enhanced market data
 */
function formatPricesResponse(currencies, apiData) {
  const prices = {};

  currencies.forEach(symbol => {
    const coinId = getCoinGeckoId(symbol);
    const data = apiData[coinId];

    if (data) {
      prices[symbol.toLowerCase()] = {
        symbol: symbol.toUpperCase(),
        price: data.usd || 0,
        change24h: data.usd_24h_change || 0,
        volume24h: data.usd_24h_vol || 0,
        marketCap: data.usd_market_cap || 0,
        high24h: data.high_24h || 0,
        low24h: data.low_24h || 0,
        ath: data.ath || 0,
        atl: data.atl || 0,
        circulatingSupply: data.circulating_supply || 0,
        totalSupply: data.total_supply || 0,
        image: data.image || null,
        lastUpdated: new Date().toISOString()
      };
    } else {
      // Provide default data if not available
      prices[symbol.toLowerCase()] = {
        symbol: symbol.toUpperCase(),
        price: 0,
        change24h: 0,
        volume24h: 0,
        marketCap: 0,
        high24h: 0,
        low24h: 0,
        ath: 0,
        atl: 0,
        circulatingSupply: 0,
        totalSupply: 0,
        image: null,
        lastUpdated: new Date().toISOString(),
        error: 'Price data not available'
      };
    }
  });

  return prices;
}

/**
 * Get price for a single currency
 */
async function getPrice(currency) {
  const prices = await getPrices([currency]);
  return prices[currency.toLowerCase()];
}

/**
 * Get all supported currencies
 */
function getSupportedCurrencies() {
  return SUPPORTED_CURRENCIES.map(symbol => ({
    symbol: symbol.toUpperCase(),
    id: getCoinGeckoId(symbol),
    name: getDisplayName(symbol)
  }));
}

/**
 * Get display name for currency
 */
function getDisplayName(symbol) {
  const names = {
    'btc': 'Bitcoin',
    'usdt': 'Tether (USDT)'
  };

  return names[symbol.toLowerCase()] || symbol.toUpperCase();
}

/**
 * Clear price cache (useful for testing or manual refresh)
 */
function clearCache() {
  priceCache = {};
  lastFetchTime = 0;
}

module.exports = {
  getPrices,
  getPrice,
  getSupportedCurrencies,
  clearCache,
  SUPPORTED_CURRENCIES
};
