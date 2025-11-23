/**
 * React Hook for Blockchain Operations
 * Provides easy access to Tatum blockchain service
 */

import { useState, useCallback, useEffect } from 'react';
import { tatumService } from '@/lib/blockchain/tatum';

export interface BlockchainState {
  blockNumber: string | null;
  gasPrice: string | null;
  balance: string | null;
  loading: boolean;
  error: string | null;
}

export const useBlockchain = () => {
  const [state, setState] = useState<BlockchainState>({
    blockNumber: null,
    gasPrice: null,
    balance: null,
    loading: false,
    error: null
  });

  /**
   * Fetch current block number
   */
  const fetchBlockNumber = useCallback(async () => {
    try {
      setState(prev => ({ ...prev, loading: true, error: null }));
      const blockNumber = await tatumService.getCurrentBlockNumber();
      const blockNum = parseInt(blockNumber, 16);
      setState(prev => ({
        ...prev,
        blockNumber: blockNum.toLocaleString(),
        loading: false
      }));
      return blockNum;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to fetch block number';
      setState(prev => ({ ...prev, error: errorMessage, loading: false }));
      throw error;
    }
  }, []);

  /**
   * Fetch current gas price
   */
  const fetchGasPrice = useCallback(async () => {
    try {
      setState(prev => ({ ...prev, loading: true, error: null }));
      const gasPrice = await tatumService.getGasPrice();
      const gasPriceGwei = tatumService.weiToGwei(gasPrice);
      setState(prev => ({
        ...prev,
        gasPrice: gasPriceGwei,
        loading: false
      }));
      return gasPriceGwei;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to fetch gas price';
      setState(prev => ({ ...prev, error: errorMessage, loading: false }));
      throw error;
    }
  }, []);

  /**
   * Fetch balance for an address
   */
  const fetchBalance = useCallback(async (address: string) => {
    try {
      if (!tatumService.isValidAddress(address)) {
        throw new Error('Invalid Ethereum address');
      }

      setState(prev => ({ ...prev, loading: true, error: null }));
      const balance = await tatumService.getBalance(address);
      const balanceEth = tatumService.weiToEth(balance);
      setState(prev => ({
        ...prev,
        balance: balanceEth,
        loading: false
      }));
      return balanceEth;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to fetch balance';
      setState(prev => ({ ...prev, error: errorMessage, loading: false }));
      throw error;
    }
  }, []);

  /**
   * Fetch all blockchain data
   */
  const fetchBlockchainData = useCallback(async (address?: string) => {
    try {
      setState(prev => ({ ...prev, loading: true, error: null }));
      
      const blockNumber = await tatumService.getCurrentBlockNumber();
      const gasPrice = await tatumService.getGasPrice();
      const balance = address ? await tatumService.getBalance(address) : '0x0';

      const blockNum = parseInt(blockNumber, 16);
      const gasPriceGwei = tatumService.weiToGwei(gasPrice);
      const balanceEth = tatumService.weiToEth(balance);

      setState(prev => ({
        ...prev,
        blockNumber: blockNum.toLocaleString(),
        gasPrice: gasPriceGwei,
        balance: balanceEth,
        loading: false
      }));

      return { blockNumber: blockNum, gasPrice: gasPriceGwei, balance: balanceEth };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to fetch blockchain data';
      setState(prev => ({ ...prev, error: errorMessage, loading: false }));
      throw error;
    }
  }, []);

  /**
   * Get transaction details
   */
  const getTransaction = useCallback(async (txHash: string) => {
    try {
      setState(prev => ({ ...prev, loading: true, error: null }));
      const tx = await tatumService.getTransaction(txHash);
      setState(prev => ({ ...prev, loading: false }));
      return tx;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to fetch transaction';
      setState(prev => ({ ...prev, error: errorMessage, loading: false }));
      throw error;
    }
  }, []);

  /**
   * Estimate gas for a transaction
   */
  const estimateGas = useCallback(async (to: string, from: string, value: string = '0') => {
    try {
      setState(prev => ({ ...prev, loading: true, error: null }));
      const gas = await tatumService.estimateGas(to, from, value);
      const gasNum = parseInt(gas, 16);
      setState(prev => ({ ...prev, loading: false }));
      return gasNum;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to estimate gas';
      setState(prev => ({ ...prev, error: errorMessage, loading: false }));
      throw error;
    }
  }, []);

  /**
   * Clear error
   */
  const clearError = useCallback(() => {
    setState(prev => ({ ...prev, error: null }));
  }, []);

  return {
    ...state,
    fetchBlockNumber,
    fetchGasPrice,
    fetchBalance,
    fetchBlockchainData,
    getTransaction,
    estimateGas,
    clearError,
    isConfigured: tatumService.getApiKeyStatus().configured
  };
};

export default useBlockchain;
