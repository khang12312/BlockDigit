                                                                                                                                                          import axios from 'axios';
import Cookies from 'js-cookie';
import { APP_CONFIG } from '@/config/env';

// Create axios instance for blockchain API
const blockchainAPI = axios.create({
  baseURL: `${APP_CONFIG.apiBaseUrl}/blockchain`,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add token to requests
blockchainAPI.interceptors.request.use(
  (config) => {
    const token = Cookies.get('accessToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Blockchain API functions
export const blockchainService = {
  // Create new wallet
  createWallet: () => blockchainAPI.post('/create-wallet'),

  // Get wallet balance
  getBalance: (network: string = 'ethereum') => 
    blockchainAPI.get(`/balance/${network}`),

  // Get token balance
  getTokenBalance: (tokenAddress: string, network: string = 'ethereum') =>
    blockchainAPI.post('/token-balance', { tokenAddress, network }),

  // Get transaction details
  getTransaction: (txHash: string, network: string = 'ethereum') =>
    blockchainAPI.get(`/transaction/${txHash}/${network}`),

  // Send native currency
  sendNativeCurrency: (toAddress: string, amount: string, network: string = 'ethereum') =>
    blockchainAPI.post('/send', { toAddress, amount, network }),

  // Send ERC-20 tokens
  sendToken: (toAddress: string, tokenAddress: string, amount: string, network: string = 'ethereum') =>
    blockchainAPI.post('/send-token', { toAddress, tokenAddress, amount, network }),

  // Estimate gas
  estimateGas: (to: string, value?: string, data?: string, network: string = 'ethereum') =>
    blockchainAPI.post('/estimate-gas', { to, value, data, network }),

  // Get gas prices
  getGasPrices: (network: string = 'ethereum') =>
    blockchainAPI.get(`/gas-prices/${network}`),

  // Get current block number
  getCurrentBlock: (network: string = 'ethereum') =>
    blockchainAPI.get(`/block/${network}`),

  // Validate address
  validateAddress: (address: string) =>
    blockchainAPI.post('/validate-address', { address }),
};

export default blockchainService;
