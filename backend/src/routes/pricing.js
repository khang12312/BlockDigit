const express = require('express');
const pricingService = require('../services/cryptoPricing');
const coinMarketCapService = require('../services/coinMarketCap');

const router = express.Router();

/**
 * @route   GET /api/v1/pricing/currencies
 * @desc    Get list of all supported currencies
 * @access  Public
 */
router.get('/currencies', async (req, res) => {
  try {
    // Use real pricing service to get supported currencies
    const currencies = pricingService.getSupportedCurrencies();
    
    res.json({
      success: true,
      data: {
        currencies,
        total: currencies.length
      }
    });
  } catch (error) {
    console.error('Get currencies error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch supported currencies',
      error: error.message
    });
  }
});

/**
 * @route   GET /api/v1/pricing/prices
 * @desc    Get current prices for all or specified currencies
 * @access  Public
 * @query   currencies - Comma-separated list of currency symbols (optional)
 */
router.get('/prices', async (req, res) => {
  try {
    // Get currencies from query or use default
    const { currencies } = req.query;
    let currencyList = ['btc', 'usdt']; // Default supported currencies
    
    if (currencies) {
      currencyList = currencies.split(',').map(c => c.trim().toLowerCase());
    }

    // Use real pricing service (now handles errors gracefully)
    const prices = await pricingService.getPrices(currencyList);

    // Check if any prices have errors
    const hasErrors = Object.values(prices).some(price => price.error);

    res.json({
      success: !hasErrors,
      data: {
        prices,
        count: Object.keys(prices).length,
        timestamp: new Date().toISOString()
      },
      ...(hasErrors && { 
        warning: 'Some price data may be unavailable due to API issues' 
      })
    });
  } catch (error) {
    // This should rarely happen now since getPrices handles errors internally
    res.status(500).json({
      success: false,
      message: 'Failed to fetch cryptocurrency prices',
      error: error.message
    });
  }
});

/**
 * @route   GET /api/v1/pricing/price/:currency
 * @desc    Get current price for a specific currency
 * @access  Public
 */
router.get('/price/:currency', async (req, res) => {
  try {
    const { currency } = req.params;
    const currencyLower = currency.toLowerCase();
    
    // Use real pricing service
    const price = await pricingService.getPrice(currencyLower);

    if (!price || price.error) {
      return res.status(404).json({
        success: false,
        message: `Currency '${currency}' not found or not supported`
      });
    }

    res.json({
      success: true,
      data: {
        currency: price.symbol,
        price: price.price,
        change24h: price.change24h,
        volume24h: price.volume24h,
        marketCap: price.marketCap,
        lastUpdated: price.lastUpdated
      }
    });
  } catch (error) {
    console.error('Get price error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch price',
      error: error.message
    });
  }
});

/**
 * @route   POST /api/v1/pricing/refresh
 * @desc    Force refresh price cache
 * @access  Public
 */
router.post('/refresh', async (req, res) => {
  try {
    pricingService.clearCache();
    const prices = await pricingService.getPrices();

    res.json({
      success: true,
      message: 'Price cache refreshed successfully',
      data: {
        prices,
        count: Object.keys(prices).length,
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    console.error('Refresh prices error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to refresh prices',
      error: error.message
    });
  }
});

/**
 * @route   POST /api/v1/pricing/convert
 * @desc    Convert amount from one currency to another
 * @access  Public
 */
router.post('/convert', async (req, res) => {
  try {
    const { from, to, amount } = req.body;

    // Validation
    if (!from || !to || !amount) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields: from, to, amount'
      });
    }

    if (isNaN(amount) || amount <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Amount must be a positive number'
      });
    }

    // Get prices
    const prices = await pricingService.getPrices([from, to]);
    const fromPrice = prices[from.toLowerCase()];
    const toPrice = prices[to.toLowerCase()];

    if (!fromPrice || !toPrice) {
      return res.status(400).json({
        success: false,
        message: 'Invalid currency symbols'
      });
    }

    // Calculate conversion
    const usdValue = amount * fromPrice.price;
    const convertedAmount = toPrice.price > 0 ? usdValue / toPrice.price : 0;

    res.json({
      success: true,
      data: {
        from: {
          currency: from.toUpperCase(),
          amount: parseFloat(amount),
          price: fromPrice.price
        },
        to: {
          currency: to.toUpperCase(),
          amount: convertedAmount,
          price: toPrice.price
        },
        usdValue,
        rate: toPrice.price > 0 ? fromPrice.price / toPrice.price : 0,
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    console.error('Convert currency error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to convert currency',
      error: error.message
    });
  }
});

/**
 * @route   GET /api/v1/pricing/top50
 * @desc    Get Top 50 cryptocurrencies from CoinMarketCap (backward compatibility)
 * @access  Public
 */
router.get('/top50', async (req, res) => {
  try {
    // Use getAllCoins with limit 50 instead of separate function
    const cryptos = await coinMarketCapService.getAllCoins(1, 50);
    
    // Transform to match expected format
    const cryptocurrencies = cryptos.map((coin) => ({
      id: coin.id,
      name: coin.name,
      symbol: coin.symbol,
      rank: coin.rank,
      price: coin.price || 0,
      percentChange24h: coin.change24h || 0,
      percentChange7d: coin.change7d || 0,
      marketCap: coin.marketCap || 0,
      volume24h: coin.volume24h || 0,
      image: coin.image
    }));

    res.json({
      success: true,
      data: {
        cryptocurrencies,
        count: cryptocurrencies.length,
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    // Suppress timeout errors in logs
    const errorMsg = error.message || String(error);
    if (!errorMsg.includes('timeout') && !errorMsg.includes('aborted')) {
    console.error('Get top 50 error:', error);
    }
    res.status(500).json({
      success: false,
      message: 'Failed to fetch top 50 cryptocurrencies',
      error: errorMsg.includes('timeout') ? 'Request timeout' : error.message
    });
  }
});

/**
 * @route   GET /api/v1/pricing/crypto/:symbol
 * @desc    Get specific cryptocurrency by symbol
 * @access  Public
 */
router.get('/crypto/:symbol', async (req, res) => {
  try {
    const { symbol } = req.params;
    const crypto = await coinMarketCapService.getCryptoBySymbol(symbol);

    if (!crypto) {
      return res.status(404).json({
        success: false,
        message: `Cryptocurrency '${symbol}' not found in top 50`
      });
    }

    res.json({
      success: true,
      data: crypto
    });
  } catch (error) {
    console.error('Get crypto by symbol error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch cryptocurrency',
      error: error.message
    });
  }
});

/**
 * @route   POST /api/v1/pricing/cmc-convert
 * @desc    Convert price using CoinMarketCap API
 * @access  Public
 */
router.post('/cmc-convert', async (req, res) => {
  try {
    const { amount, from, to } = req.body;

    if (!amount || !from || !to) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields: amount, from, to'
      });
    }

    const result = await coinMarketCapService.convertPrice(amount, from, to);

    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    console.error('CMC convert error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to convert price',
      error: error.message
    });
  }
});

/**
 * @route   GET /api/v1/pricing/trending
 * @desc    Get trending coins (top gainers in 24h)
 * @access  Public
 */
router.get('/trending', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 10;
    const coins = await coinMarketCapService.getTrendingCoins(limit);

    res.json({
      success: true,
      data: coins,
      count: coins.length,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    // Suppress timeout errors in logs
    const errorMsg = error.message || String(error);
    if (!errorMsg.includes('timeout') && !errorMsg.includes('aborted')) {
    console.error('Get trending coins error:', error);
    }
    res.status(500).json({
      success: false,
      message: 'Failed to fetch trending coins. Please try again later.',
      error: errorMsg.includes('timeout') ? 'Request timeout' : error.message
    });
  }
});

/**
 * @route   GET /api/v1/pricing/popular
 * @desc    Get popular coins (by market cap)
 * @access  Public
 */
router.get('/popular', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 20;
    const coins = await coinMarketCapService.getPopularCoins(limit);

    res.json({
      success: true,
      data: coins,
      count: coins.length,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Get popular coins error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch popular coins',
      error: error.message
    });
  }
});

/**
 * @route   GET /api/v1/pricing/coins
 * @desc    Get all coins with pagination
 * @access  Public
 */
router.get('/coins', async (req, res) => {
  try {
    const start = parseInt(req.query.start) || 1;
    const limit = Math.min(parseInt(req.query.limit) || 100, 5000); // Max 5000 coins per request
    const coins = await coinMarketCapService.getAllCoins(start, limit);

    res.json({
      success: true,
      data: coins,
      count: coins.length,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    // Suppress timeout errors in logs
    const errorMsg = error.message || String(error);
    if (!errorMsg.includes('timeout') && !errorMsg.includes('aborted')) {
    console.error('Get all coins error:', error);
    }
    res.status(500).json({
      success: false,
      message: 'Failed to fetch coins. Please try again later.',
      error: errorMsg.includes('timeout') ? 'Request timeout' : error.message
    });
  }
});

/**
 * @route   GET /api/v1/pricing/coin/:symbol
 * @desc    Get coin details by symbol
 * @access  Public
 */
router.get('/coin/:symbol', async (req, res) => {
  try {
    const { symbol } = req.params;
    const coin = await coinMarketCapService.getCoinBySymbol(symbol);

    if (!coin) {
      return res.status(404).json({
        success: false,
        message: `Coin '${symbol}' not found`
      });
    }

    res.json({
      success: true,
      data: coin
    });
  } catch (error) {
    console.error('Get coin by symbol error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch coin',
      error: error.message
    });
  }
});

module.exports = router;



