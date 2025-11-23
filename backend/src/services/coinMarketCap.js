/**
 * CoinMarketCap Service
 * Handles all CoinMarketCap API interactions
 */

const axios = require('axios');

const COINMARKETCAP_API_KEY = process.env.COINMARKETCAP_API_KEY || '2a4f28b9578843eaa980935455ece537';
const COINMARKETCAP_BASE_URL = 'https://pro-api.coinmarketcap.com/v1';

// Create axios instance with default headers
const cmcAPI = axios.create({
  baseURL: COINMARKETCAP_BASE_URL,
  headers: {
    'X-CMC_PRO_API_KEY': COINMARKETCAP_API_KEY,
    'Accept': 'application/json',
  },
  timeout: 30000, // Increased timeout to 30 seconds for better reliability
});

/**
 * Get trending coins (top gainers in 24h)
 */
async function getTrendingCoins(limit = 10) {
  try {
    const response = await cmcAPI.get('/cryptocurrency/listings/latest', {
      params: {
        start: 1,
        limit: 100,
        sort: 'percent_change_24h',
        sort_dir: 'desc',
        convert: 'USD',
      },
    });

    const coins = response.data.data.slice(0, limit).map((coin) => ({
      id: coin.id,
      name: coin.name,
      symbol: coin.symbol,
      price: coin.quote.USD.price,
      change24h: coin.quote.USD.percent_change_24h,
      change7d: coin.quote.USD.percent_change_7d,
      marketCap: coin.quote.USD.market_cap,
      volume24h: coin.quote.USD.volume_24h,
      rank: coin.cmc_rank,
      image: `https://s2.coinmarketcap.com/static/img/coins/64x64/${coin.id}.png`,
      networks: coin.platform ? [coin.platform.name.toLowerCase()] : ['ethereum'],
    }));

    return coins;
  } catch (error) {
    // Silent error handling for timeout/aborted requests
    const errorMsg = error.message || String(error);
    if (!errorMsg.includes('timeout') && !errorMsg.includes('aborted')) {
    console.error('Error fetching trending coins from CoinMarketCap:', error.response?.data || error.message);
    }
    throw new Error(error.response?.data?.status?.error_message || 'Failed to fetch trending coins');
  }
}

/**
 * Get popular coins (by market cap)
 */
async function getPopularCoins(limit = 20) {
  try {
    const response = await cmcAPI.get('/cryptocurrency/listings/latest', {
      params: {
        start: 1,
        limit,
        sort: 'market_cap',
        sort_dir: 'desc',
        convert: 'USD',
      },
    });

    const coins = response.data.data.map((coin) => ({
      id: coin.id,
      name: coin.name,
      symbol: coin.symbol,
      price: coin.quote.USD.price,
      change24h: coin.quote.USD.percent_change_24h,
      change7d: coin.quote.USD.percent_change_7d,
      marketCap: coin.quote.USD.market_cap,
      volume24h: coin.quote.USD.volume_24h,
      rank: coin.cmc_rank,
      image: `https://s2.coinmarketcap.com/static/img/coins/64x64/${coin.id}.png`,
      networks: coin.platform ? [coin.platform.name.toLowerCase()] : ['ethereum'],
    }));

    return coins;
  } catch (error) {
    // Silent error handling for timeout/aborted requests
    const errorMsg = error.message || String(error);
    if (!errorMsg.includes('timeout') && !errorMsg.includes('aborted')) {
    console.error('Error fetching popular coins from CoinMarketCap:', error.response?.data || error.message);
    }
    throw new Error(error.response?.data?.status?.error_message || 'Failed to fetch popular coins');
  }
}

/**
 * Get all coins with pagination
 */
async function getAllCoins(start = 1, limit = 100) {
  try {
    const response = await cmcAPI.get('/cryptocurrency/listings/latest', {
      params: {
        start,
        limit,
        sort: 'market_cap',
        sort_dir: 'desc',
        convert: 'USD',
      },
    });

    const coins = response.data.data.map((coin) => ({
      id: coin.id,
      name: coin.name,
      symbol: coin.symbol,
      price: coin.quote.USD.price,
      change24h: coin.quote.USD.percent_change_24h,
      change7d: coin.quote.USD.percent_change_7d,
      marketCap: coin.quote.USD.market_cap,
      volume24h: coin.quote.USD.volume_24h,
      rank: coin.cmc_rank,
      image: `https://s2.coinmarketcap.com/static/img/coins/64x64/${coin.id}.png`,
      networks: coin.platform ? [coin.platform.name.toLowerCase()] : ['ethereum'],
    }));

    return coins;
  } catch (error) {
    // Silent error handling for timeout/aborted requests
    const errorMsg = error.message || String(error);
    if (!errorMsg.includes('timeout') && !errorMsg.includes('aborted')) {
    console.error('Error fetching all coins from CoinMarketCap:', error.response?.data || error.message);
    }
    throw new Error(error.response?.data?.status?.error_message || 'Failed to fetch coins');
  }
}

/**
 * Get Top 50 Cryptocurrencies
 * Returns the top 50 coins by market cap
 */
async function getTop50Cryptocurrencies() {
  try {
    const response = await cmcAPI.get('/cryptocurrency/listings/latest', {
      params: {
        start: 1,
        limit: 50,
        sort: 'market_cap',
        sort_dir: 'desc',
        convert: 'USD',
      },
    });

    const cryptocurrencies = response.data.data.map((coin) => ({
      id: coin.id,
      name: coin.name,
      symbol: coin.symbol,
      rank: coin.cmc_rank,
      price: coin.quote.USD.price || 0,
      percentChange24h: coin.quote.USD.percent_change_24h || 0,
      percentChange7d: coin.quote.USD.percent_change_7d || 0,
      marketCap: coin.quote.USD.market_cap || 0,
      volume24h: coin.quote.USD.volume_24h || 0,
      image: `https://s2.coinmarketcap.com/static/img/coins/64x64/${coin.id}.png`,
    }));

    return cryptocurrencies;
  } catch (error) {
    // Silent error handling for timeout/aborted requests
    const errorMsg = error.message || String(error);
    if (!errorMsg.includes('timeout') && !errorMsg.includes('aborted')) {
      console.error('Error fetching top 50 from CoinMarketCap:', error.response?.data || error.message);
    }
    throw new Error(error.response?.data?.status?.error_message || 'Failed to fetch top 50 cryptocurrencies');
  }
}

/**
 * Get coin details by symbol
 */
async function getCoinBySymbol(symbol) {
  try {
    const response = await cmcAPI.get('/cryptocurrency/quotes/latest', {
      params: {
        symbol: symbol.toUpperCase(),
        convert: 'USD',
      },
    });

    const coinData = Object.values(response.data.data)[0]?.[0];
    if (!coinData) return null;

    return {
      id: coinData.id,
      name: coinData.name,
      symbol: coinData.symbol,
      price: coinData.quote.USD.price,
      change24h: coinData.quote.USD.percent_change_24h,
      change7d: coinData.quote.USD.percent_change_7d,
      marketCap: coinData.quote.USD.market_cap,
      volume24h: coinData.quote.USD.volume_24h,
      rank: coinData.cmc_rank,
      image: `https://s2.coinmarketcap.com/static/img/coins/64x64/${coinData.id}.png`,
      networks: coinData.platform ? [coinData.platform.name.toLowerCase()] : ['ethereum'],
    };
  } catch (error) {
    console.error(`Error fetching coin ${symbol} from CoinMarketCap:`, error.response?.data || error.message);
    return null;
  }
}

/**
 * Legacy methods for backward compatibility
 */
const cryptoPricing = require('./cryptoPricing');

module.exports = {
  // New CoinMarketCap methods
  getTrendingCoins,
  getPopularCoins,
  getAllCoins,
  getCoinBySymbol,
  getTop50Cryptocurrencies,
  
  // Legacy methods
  getCurrentPrices: async () => {
    return await cryptoPricing.getCurrentPrices();
  },
  
  getPrice: async (symbol) => {
    return await cryptoPricing.getPrice(symbol);
  },
  
  convertCurrency: async (amount, from, to) => {
    return await cryptoPricing.convertCurrency(amount, from, to);
  },
  
  convertPrice: async (amount, from, to) => {
    return await cryptoPricing.convertCurrency(amount, from, to);
  },
  
  // Alias for backward compatibility
  getCryptoBySymbol: getCoinBySymbol,
};
