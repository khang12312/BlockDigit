import axios from 'axios';
import Cookies from 'js-cookie';
import { APP_CONFIG, buildApiPath } from '@/config/env';

// Create axios instance
const walletAPI = axios.create({
  baseURL: `${APP_CONFIG.apiBaseUrl}/wallet`,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add token to requests
walletAPI.interceptors.request.use((config) => {
  const token = Cookies.get('accessToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export interface WalletSecrets {
  network: string;
  address: string;
  privateKey: string;
  mnemonic?: string | null;
}

export interface BlockchainTokenBalance {
  balance: string;
  balanceRaw?: string;
  symbol: string;
}

export interface BlockchainBalances {
  network: string;
  walletAddress: string;
  native?: BlockchainTokenBalance;
  usdt?: BlockchainTokenBalance;
}

export interface TokenWalletEntry {
  address: string;
  verified?: boolean;
  network?: string;
  addedAt?: string | null;
  added_at?: string | null;
}

export interface WalletTokenMap {
  usdtz?: TokenWalletEntry;
  btcbsc?: TokenWalletEntry;
  [key: string]: TokenWalletEntry | undefined;
}

export interface WalletBalanceData {
  network: string;
  walletAddress: string | null;
  address: string | null;
  internal: {
    available: number;
    totalEarnings: number;
    currency: string;
  };
  blockchain: BlockchainBalances | null;
  walletType: string;
  balance: number;
  availableBalance: number;
  balances: Record<string, number | string>;
  tokenWallets: WalletTokenMap;
  newlyCreatedWallet?: WalletSecrets | null;
}

export interface WalletBalanceResponse {
  success: boolean;
  data: WalletBalanceData;
  message?: string;
}

export interface Transaction {
  _id: string;
  type: string;
  amount: number;
  currency: string;
  balanceBefore: number;
  balanceAfter: number;
  direction: 'credit' | 'debit';
  status: string;
  description: string;
  createdAt: string;
}

export interface TransactionHistory {
  transactions: Transaction[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

export const walletService = {
  // Get wallet balance
  getBalance: async (network?: string): Promise<WalletBalanceResponse> => {
    const params = network ? { network } : {};
    const response = await walletAPI.get('/balance', { params });
    return response.data;
  },

  // Get balance for specific network
  getNetworkBalance: async (network: string) => {
    const response = await walletAPI.get(`/balance/${network}`);
    return response.data;
  },

  // Generate a wallet explicitly
  generateWallet: async (network?: string): Promise<{
    success: boolean;
    data: WalletSecrets;
    message?: string;
  }> => {
    const response = await walletAPI.post('/generate', { network });
    return response.data;
  },

  // Reveal wallet secrets (requires password)
  revealSecrets: async (payload: { password: string; network?: string }): Promise<{
    success: boolean;
    data: WalletSecrets;
    message?: string;
  }> => {
    const response = await walletAPI.post('/reveal', payload);
    return response.data;
  },

  // Withdraw funds (internal balance - requires KYC)
  withdraw: async (amount: number, toAddress: string, network: string) => {
    const response = await walletAPI.post('/withdraw', {
      amount,
      toAddress,
      network,
    });
    return response.data;
  },

  // Send directly from blockchain wallet (e.g., to Binance)
  sendBlockchain: async (payload: {
    toAddress: string;
    amount: number;
    network: string;
    currency: 'native' | 'usdt';
    password: string;
  }) => {
    const response = await walletAPI.post('/send-blockchain', payload);
    return response.data;
  },

  // Transfer to another user
  transfer: async (amount: number, recipientUsername: string) => {
    const response = await walletAPI.post('/transfer', {
      amount,
      recipientUsername,
    });
    return response.data;
  },

  // Get transaction history
  getTransactions: async (
    page: number = 1,
    limit: number = 20,
    type?: string
  ): Promise<{ success: boolean; data: TransactionHistory }> => {
    const params: any = { page, limit };
    if (type) params.type = type;
    
    const response = await walletAPI.get('/transactions', { params });
    return response.data;
  },

  // Check for incoming blockchain deposits
  checkDeposits: async (network: string = 'ethereum'): Promise<{ success: boolean; data: any }> => {
    const response = await walletAPI.post('/check-deposits', { network });
    return response.data;
  },

  // Get all user wallets (main + mining wallets)
  getAllWallets: async (): Promise<{ success: boolean; data: any }> => {
    const response = await walletAPI.get('/mining-wallets');
    return response.data;
  },

  // Get wallet addresses
  getAddresses: async (): Promise<{ success: boolean; data: any }> => {
    const response = await walletAPI.get('/addresses');
    return response.data;
  },
};

export default walletService;
