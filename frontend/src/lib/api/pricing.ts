import axios from 'axios';
import { APP_CONFIG, buildApiPath } from '@/config/env';

const API_URL = APP_CONFIG.apiBaseUrl;

export interface CryptoCurrency {
  symbol: string;
  id: string;
  name: string;
}

export interface CryptoPrice {
  symbol: string;
  price: number;
  change24h: number;
  volume24h: number;
  marketCap: number;
  high24h: number;
  low24h: number;
  ath: number;
  atl: number;
  circulatingSupply: number;
  totalSupply: number;
  image: string | null;
  lastUpdated: string;
  error?: string;
}

export interface PricesResponse {
  success: boolean;
  data: {
    prices: Record<string, CryptoPrice>;
    count: number;
    timestamp: string;
  };
}

export interface CurrenciesResponse {
  success: boolean;
  data: {
    currencies: CryptoCurrency[];
    total: number;
  };
}

export interface ConversionRequest {
  from: string;
  to: string;
  amount: number;
}

export interface ConversionResponse {
  success: boolean;
  data: {
    from: {
      currency: string;
      amount: number;
      price: number;
    };
    to: {
      currency: string;
      amount: number;
      price: number;
    };
    usdValue: number;
    rate: number;
    timestamp: string;
  };
}

/**
 * Get list of all supported currencies
 */
export async function getSupportedCurrencies(): Promise<CryptoCurrency[]> {
  try {
    const response = await axios.get<CurrenciesResponse>(buildApiPath('/pricing/currencies'));
    return response.data.data.currencies;
  } catch (error) {
    console.error('Error fetching supported currencies:', error);
    throw error;
  }
}

/**
 * Get current prices for all currencies
 */
export async function getAllPrices(): Promise<Record<string, CryptoPrice>> {
  try {
    const response = await axios.get<PricesResponse>(buildApiPath('/pricing/prices'));
    return response.data.data.prices;
  } catch (error) {
    console.error('Error fetching prices:', error);
    throw error;
  }
}

/**
 * Get current prices for specific currencies
 */
export async function getPrices(currencies: string[]): Promise<Record<string, CryptoPrice>> {
  try {
    const currencyList = currencies.join(',');
    const response = await axios.get<PricesResponse>(
      buildApiPath(`/pricing/prices?currencies=${currencyList}`)
    );
    return response.data.data.prices;
  } catch (error) {
    console.error('Error fetching prices:', error);
    throw error;
  }
}

/**
 * Get price for a single currency
 */
export async function getPrice(currency: string): Promise<CryptoPrice> {
  try {
    const response = await axios.get<{ success: boolean; data: CryptoPrice }>(
      buildApiPath(`/pricing/price/${currency}`)
    );
    return response.data.data;
  } catch (error) {
    console.error(`Error fetching price for ${currency}:`, error);
    throw error;
  }
}

/**
 * Refresh price cache
 */
export async function refreshPrices(): Promise<Record<string, CryptoPrice>> {
  try {
    const response = await axios.post<PricesResponse>(buildApiPath('/pricing/refresh'));
    return response.data.data.prices;
  } catch (error) {
    console.error('Error refreshing prices:', error);
    throw error;
  }
}

/**
 * Convert amount from one currency to another
 */
export async function convertCurrency(
  from: string,
  to: string,
  amount: number
): Promise<ConversionResponse['data']> {
  try {
    const response = await axios.post<ConversionResponse>(buildApiPath('/pricing/convert'), {
      from,
      to,
      amount,
    });
    return response.data.data;
  } catch (error) {
    console.error('Error converting currency:', error);
    throw error;
  }
}

/**
 * Format price with appropriate decimal places
 */
export function formatPrice(price: number): string {
  if (price >= 1000) {
    return price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  } else if (price >= 1) {
    return price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 4 });
  } else if (price >= 0.01) {
    return price.toLocaleString('en-US', { minimumFractionDigits: 4, maximumFractionDigits: 6 });
  } else {
    return price.toLocaleString('en-US', { minimumFractionDigits: 6, maximumFractionDigits: 8 });
  }
}

/**
 * Format percentage change
 */
export function formatChange(change: number): string {
  const sign = change >= 0 ? '+' : '';
  return `${sign}${change.toFixed(2)}%`;
}

/**
 * Get color class for price change
 */
export function getChangeColor(change: number): string {
  if (change > 0) return 'text-success-400';
  if (change < 0) return 'text-red-400';
  return 'text-secondary-400';
}

/**
 * Format large numbers (for market cap and volume)
 */
export function formatLargeNumber(num: number): string {
  if (num >= 1e9) {
    return `$${(num / 1e9).toFixed(2)}B`;
  } else if (num >= 1e6) {
    return `$${(num / 1e6).toFixed(2)}M`;
  } else if (num >= 1e3) {
    return `$${(num / 1e3).toFixed(2)}K`;
  }
  return `$${num.toFixed(2)}`;
}
