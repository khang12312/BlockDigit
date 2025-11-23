import axios from 'axios';
import { buildApiPath } from '@/config/env';

export interface CoinInfo {
  id: number;
  name: string;
  symbol: string;
  price: number;
  change24h: number;
  change7d: number;
  marketCap: number;
  volume24h: number;
  rank: number;
  image: string;
  networks?: string[];
}

// Get trending coins (top gainers in 24h)
export async function getTrendingCoins(limit: number = 10): Promise<CoinInfo[]> {
  try {
    const response = await axios.get<{ success: boolean; data: CoinInfo[] }>(
      buildApiPath(`/pricing/trending?limit=${limit}`)
    );

    if (!response.data.success) {
      throw new Error('Failed to fetch trending coins');
    }

    return response.data.data;
  } catch (error: any) {
    console.error('Error fetching trending coins:', error);
    throw new Error(error.response?.data?.message || error.message || 'Failed to fetch trending coins');
  }
}

// Get popular coins (by market cap)
export async function getPopularCoins(limit: number = 20): Promise<CoinInfo[]> {
  try {
    const response = await axios.get<{ success: boolean; data: CoinInfo[] }>(
      buildApiPath(`/pricing/popular?limit=${limit}`)
    );

    if (!response.data.success) {
      throw new Error('Failed to fetch popular coins');
    }

    return response.data.data;
  } catch (error: any) {
    console.error('Error fetching popular coins:', error);
    throw new Error(error.response?.data?.message || error.message || 'Failed to fetch popular coins');
  }
}

// Get all coins with pagination
export async function getAllCoins(start: number = 1, limit: number = 100): Promise<CoinInfo[]> {
  try {
    const response = await axios.get<{ success: boolean; data: CoinInfo[] }>(
      buildApiPath(`/pricing/coins?start=${start}&limit=${limit}`)
    );

    if (!response.data.success) {
      throw new Error('Failed to fetch coins');
    }

    return response.data.data;
  } catch (error: any) {
    console.error('Error fetching all coins:', error);
    throw new Error(error.response?.data?.message || error.message || 'Failed to fetch coins');
  }
}

// Get coin details by symbol
export async function getCoinBySymbol(symbol: string): Promise<CoinInfo | null> {
  try {
    const response = await axios.get<{ success: boolean; data: CoinInfo }>(
      buildApiPath(`/pricing/coin/${symbol.toUpperCase()}`)
    );

    if (!response.data.success || !response.data.data) {
      return null;
    }

    return response.data.data;
  } catch (error: any) {
    console.error(`Error fetching coin ${symbol}:`, error);
    return null;
  }
}

