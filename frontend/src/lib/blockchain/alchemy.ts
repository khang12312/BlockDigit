import axios from 'axios';

export interface BlockchainData {
  blockNumber: string;
  gasPrice: string;
  balance: string;
  transactions: Transaction[];
}

export interface Transaction {
  hash: string;
  from: string;
  to: string;
  value: string;
  gasPrice: string;
  gasUsed: string;
  timestamp: number;
}

export interface CoinPrice {
  symbol: string;
  price: number;
  change24h: number;
  marketCap: number;
  volume24h: number;
}

class AlchemyService {
  private apiKey: string;
  private baseUrl: string;

  constructor() {
    this.apiKey = process.env.NEXT_PUBLIC_ALCHEMY_API_KEY || '';
    this.baseUrl = `https://eth-mainnet.g.alchemy.com/v2/${this.apiKey}`;
  }

  async makeRequest(method: string, params: any[] = []) {
    try {
      const response = await axios.post(this.baseUrl, {
        id: 1,
        jsonrpc: '2.0',
        method,
        params
      }, {
        headers: {
          'accept': 'application/json',
          'content-type': 'application/json'
        }
      });
      return response.data.result;
    } catch (error) {
      console.error('Alchemy API Error:', error);
      throw error;
    }
  }

  async getCurrentBlockNumber(): Promise<string> {
    return await this.makeRequest('eth_blockNumber');
  }

  async getGasPrice(): Promise<string> {
    return await this.makeRequest('eth_gasPrice');
  }

  async getBalance(address: string): Promise<string> {
    return await this.makeRequest('eth_getBalance', [address, 'latest']);
  }

  async getTransactionHistory(address: string): Promise<Transaction[]> {
    try {
      const result = await this.makeRequest('alchemy_getAssetTransfers', [{
        fromAddress: address,
        category: ['external', 'internal', 'erc20', 'erc721', 'erc1155'],
        maxCount: '0x14', // 20 transactions
        order: 'desc'
      }]);
      
      return result.transfers?.map((tx: any) => ({
        hash: tx.hash,
        from: tx.from,
        to: tx.to,
        value: tx.value || '0',
        gasPrice: '0',
        gasUsed: '0',
        timestamp: Date.now()
      })) || [];
    } catch (error) {
      console.error('Error fetching transaction history:', error);
      return [];
    }
  }

  async getBlockchainData(address?: string): Promise<BlockchainData> {
    const [blockNumber, gasPrice, balance, transactions] = await Promise.all([
      this.getCurrentBlockNumber(),
      this.getGasPrice(),
      address ? this.getBalance(address) : Promise.resolve('0'),
      address ? this.getTransactionHistory(address) : Promise.resolve([])
    ]);

    return {
      blockNumber,
      gasPrice,
      balance,
      transactions
    };
  }
}

// Mock coin price data (in production, you'd use a real API like CoinGecko)
export const mockCoinPrices: CoinPrice[] = [
  {
    symbol: 'BTC',
    price: 67420.50,
    change24h: 2.45,
    marketCap: 1320000000000,
    volume24h: 28500000000
  },
  {
    symbol: 'ETH',
    price: 2650.75,
    change24h: -1.23,
    marketCap: 318000000000,
    volume24h: 15200000000
  },
  {
    symbol: 'BNB',
    price: 315.20,
    change24h: 0.87,
    marketCap: 47000000000,
    volume24h: 1800000000
  },
  {
    symbol: 'ADA',
    price: 0.45,
    change24h: 3.21,
    marketCap: 16000000000,
    volume24h: 850000000
  },
  {
    symbol: 'SOL',
    price: 185.30,
    change24h: -2.15,
    marketCap: 87000000000,
    volume24h: 3200000000
  }
];

export const alchemyService = new AlchemyService();
