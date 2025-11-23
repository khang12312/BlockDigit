/**
 * Tatum Blockchain Service for Frontend
 * Uses Tatum API key configured in .env.local
 * Supports direct RPC calls to Ethereum mainnet via Tatum gateway
 */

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

class TatumService {
  private apiKey: string;
  private rpcUrl: string;
  private network: string = 'ethereum-mainnet';

  constructor() {
    this.apiKey = process.env.NEXT_PUBLIC_TATUM_API_KEY_MAINNET || '';
    
    if (!this.apiKey) {
      console.warn('⚠️ NEXT_PUBLIC_TATUM_API_KEY_MAINNET not configured in .env.local');
    }
    
    // Construct RPC URL with API key
    this.rpcUrl = `https://x-api-key:${this.apiKey}@ethereum-mainnet.gateway.tatum.io`;
  }

  /**
   * Make JSON-RPC call to Tatum gateway
   */
  private async makeRpcRequest(method: string, params: any[] = []): Promise<any> {
    try {
      if (!this.apiKey) {
        throw new Error('Tatum API key not configured');
      }

      const response = await axios.post(
        this.rpcUrl,
        {
          jsonrpc: '2.0',
          method,
          params,
          id: 1
        },
        {
          headers: {
            'Content-Type': 'application/json'
          },
          timeout: 10000
        }
      );

      if (response.data.error) {
        throw new Error(`RPC Error: ${response.data.error.message}`);
      }

      return response.data.result;
    } catch (error) {
      console.error(`Tatum RPC Error (${method}):`, error);
      throw error;
    }
  }

  /**
   * Get current block number
   */
  async getCurrentBlockNumber(): Promise<string> {
    try {
      const blockNumber = await this.makeRpcRequest('eth_blockNumber');
      return blockNumber;
    } catch (error) {
      console.error('Error fetching block number:', error);
      throw error;
    }
  }

  /**
   * Get current gas price in Wei
   */
  async getGasPrice(): Promise<string> {
    try {
      const gasPrice = await this.makeRpcRequest('eth_gasPrice');
      return gasPrice;
    } catch (error) {
      console.error('Error fetching gas price:', error);
      throw error;
    }
  }

  /**
   * Get ETH balance for an address
   */
  async getBalance(address: string): Promise<string> {
    try {
      if (!address || !address.startsWith('0x')) {
        throw new Error('Invalid Ethereum address');
      }

      const balance = await this.makeRpcRequest('eth_getBalance', [address, 'latest']);
      return balance;
    } catch (error) {
      console.error(`Error fetching balance for ${address}:`, error);
      throw error;
    }
  }

  /**
   * Get transaction count (nonce) for an address
   */
  async getTransactionCount(address: string): Promise<string> {
    try {
      if (!address || !address.startsWith('0x')) {
        throw new Error('Invalid Ethereum address');
      }

      const count = await this.makeRpcRequest('eth_getTransactionCount', [address, 'latest']);
      return count;
    } catch (error) {
      console.error(`Error fetching transaction count for ${address}:`, error);
      throw error;
    }
  }

  /**
   * Get transaction details by hash
   */
  async getTransaction(txHash: string): Promise<any> {
    try {
      if (!txHash || !txHash.startsWith('0x')) {
        throw new Error('Invalid transaction hash');
      }

      const tx = await this.makeRpcRequest('eth_getTransactionByHash', [txHash]);
      return tx;
    } catch (error) {
      console.error(`Error fetching transaction ${txHash}:`, error);
      throw error;
    }
  }

  /**
   * Get transaction receipt
   */
  async getTransactionReceipt(txHash: string): Promise<any> {
    try {
      if (!txHash || !txHash.startsWith('0x')) {
        throw new Error('Invalid transaction hash');
      }

      const receipt = await this.makeRpcRequest('eth_getTransactionReceipt', [txHash]);
      return receipt;
    } catch (error) {
      console.error(`Error fetching transaction receipt for ${txHash}:`, error);
      throw error;
    }
  }

  /**
   * Estimate gas for a transaction
   */
  async estimateGas(to: string, from: string, value: string = '0', data: string = '0x'): Promise<string> {
    try {
      const gas = await this.makeRpcRequest('eth_estimateGas', [{
        from,
        to,
        value,
        data
      }]);
      return gas;
    } catch (error) {
      console.error('Error estimating gas:', error);
      throw error;
    }
  }

  /**
   * Get block details
   */
  async getBlock(blockNumber: string = 'latest'): Promise<any> {
    try {
      const block = await this.makeRpcRequest('eth_getBlockByNumber', [blockNumber, false]);
      return block;
    } catch (error) {
      console.error(`Error fetching block ${blockNumber}:`, error);
      throw error;
    }
  }

  /**
   * Get all blockchain data for an address
   */
  async getBlockchainData(address?: string): Promise<BlockchainData> {
    try {
      const promises = [
        this.getCurrentBlockNumber(),
        this.getGasPrice(),
        address ? this.getBalance(address) : Promise.resolve('0x0')
      ];

      const [blockNumber, gasPrice, balance] = await Promise.all(promises);

      return {
        blockNumber,
        gasPrice,
        balance,
        transactions: [] // Transaction history requires indexing service
      };
    } catch (error) {
      console.error('Error fetching blockchain data:', error);
      throw error;
    }
  }

  /**
   * Convert Wei to ETH
   */
  weiToEth(wei: string): string {
    try {
      const weiNum = BigInt(wei);
      const ethNum = Number(weiNum) / 1e18;
      return ethNum.toFixed(6);
    } catch (error) {
      console.error('Error converting Wei to ETH:', error);
      return '0';
    }
  }

  /**
   * Convert ETH to Wei
   */
  ethToWei(eth: string): string {
    try {
      const ethNum = parseFloat(eth);
      const weiNum = Math.floor(ethNum * 1e18);
      return '0x' + weiNum.toString(16);
    } catch (error) {
      console.error('Error converting ETH to Wei:', error);
      return '0x0';
    }
  }

  /**
   * Convert Wei to Gwei (for gas prices)
   */
  weiToGwei(wei: string): string {
    try {
      const weiNum = BigInt(wei);
      const gweiNum = Number(weiNum) / 1e9;
      return gweiNum.toFixed(2);
    } catch (error) {
      console.error('Error converting Wei to Gwei:', error);
      return '0';
    }
  }

  /**
   * Validate Ethereum address
   */
  isValidAddress(address: string): boolean {
    return /^0x[a-fA-F0-9]{40}$/.test(address);
  }

  /**
   * Get API key status (for debugging)
   */
  getApiKeyStatus(): { configured: boolean; keyPrefix: string } {
    return {
      configured: !!this.apiKey,
      keyPrefix: this.apiKey ? this.apiKey.substring(0, 20) + '...' : 'NOT SET'
    };
  }
}

// Create singleton instance
export const tatumService = new TatumService();

// Export for testing
export default tatumService;
