/**
 * Tatum Blockchain Test Component
 * Demonstrates frontend integration with Tatum API
 */

'use client';

import React, { useState, useEffect } from 'react';
import { useBlockchain } from '@/hooks/useBlockchain';
import { tatumService } from '@/lib/blockchain/tatum';

export const TatumBlockchainTest: React.FC = () => {
  const blockchain = useBlockchain();
  const [address, setAddress] = useState('0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb0');
  const [txHash, setTxHash] = useState('');
  const [apiStatus, setApiStatus] = useState<any>(null);

  useEffect(() => {
    // Check API configuration on mount
    const status = tatumService.getApiKeyStatus();
    setApiStatus(status);
  }, []);

  const handleFetchBlockNumber = async () => {
    try {
      await blockchain.fetchBlockNumber();
    } catch (error) {
      console.error('Error:', error);
    }
  };

  const handleFetchGasPrice = async () => {
    try {
      await blockchain.fetchGasPrice();
    } catch (error) {
      console.error('Error:', error);
    }
  };

  const handleFetchBalance = async () => {
    try {
      if (!address) {
        alert('Please enter an address');
        return;
      }
      await blockchain.fetchBalance(address);
    } catch (error) {
      console.error('Error:', error);
    }
  };

  const handleFetchAllData = async () => {
    try {
      await blockchain.fetchBlockchainData(address || undefined);
    } catch (error) {
      console.error('Error:', error);
    }
  };

  const handleGetTransaction = async () => {
    try {
      if (!txHash) {
        alert('Please enter a transaction hash');
        return;
      }
      await blockchain.getTransaction(txHash);
      alert('Transaction fetched! Check console for details.');
    } catch (error) {
      console.error('Error:', error);
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto p-6 bg-white rounded-lg shadow-lg">
      <h1 className="text-3xl font-bold mb-6 text-gray-800">🧪 Tatum Blockchain Test</h1>

      {/* API Status */}
      <div className="mb-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
        <h2 className="text-lg font-semibold mb-2 text-blue-900">API Configuration</h2>
        <div className="space-y-2 text-sm">
          <p>
            <span className="font-medium">Status:</span>{' '}
            {apiStatus?.configured ? (
              <span className="text-green-600 font-semibold">✅ Configured</span>
            ) : (
              <span className="text-red-600 font-semibold">❌ Not Configured</span>
            )}
          </p>
          <p>
            <span className="font-medium">API Key:</span> {apiStatus?.keyPrefix || 'NOT SET'}
          </p>
        </div>
      </div>

      {/* Blockchain Data Display */}
      <div className="mb-6 p-4 bg-gray-50 rounded-lg border border-gray-200">
        <h2 className="text-lg font-semibold mb-4 text-gray-800">Blockchain Data</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-3 bg-white rounded border border-gray-300">
            <p className="text-xs text-gray-600 mb-1">Block Number</p>
            <p className="text-xl font-bold text-gray-800">
              {blockchain.blockNumber || '-'}
            </p>
          </div>
          <div className="p-3 bg-white rounded border border-gray-300">
            <p className="text-xs text-gray-600 mb-1">Gas Price (Gwei)</p>
            <p className="text-xl font-bold text-gray-800">
              {blockchain.gasPrice || '-'}
            </p>
          </div>
          <div className="p-3 bg-white rounded border border-gray-300">
            <p className="text-xs text-gray-600 mb-1">Balance (ETH)</p>
            <p className="text-xl font-bold text-gray-800">
              {blockchain.balance || '-'}
            </p>
          </div>
        </div>
      </div>

      {/* Error Display */}
      {blockchain.error && (
        <div className="mb-6 p-4 bg-red-50 rounded-lg border border-red-200">
          <p className="text-red-800">
            <span className="font-semibold">Error:</span> {blockchain.error}
          </p>
          <button
            onClick={blockchain.clearError}
            className="mt-2 text-sm text-red-600 hover:text-red-800 underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Loading State */}
      {blockchain.loading && (
        <div className="mb-6 p-4 bg-yellow-50 rounded-lg border border-yellow-200">
          <p className="text-yellow-800">⏳ Loading...</p>
        </div>
      )}

      {/* Quick Actions */}
      <div className="mb-6">
        <h2 className="text-lg font-semibold mb-4 text-gray-800">Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <button
            onClick={handleFetchBlockNumber}
            disabled={blockchain.loading}
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:bg-gray-400 transition"
          >
            Get Block Number
          </button>
          <button
            onClick={handleFetchGasPrice}
            disabled={blockchain.loading}
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:bg-gray-400 transition"
          >
            Get Gas Price
          </button>
          <button
            onClick={handleFetchBalance}
            disabled={blockchain.loading}
            className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 disabled:bg-gray-400 transition"
          >
            Get Balance
          </button>
          <button
            onClick={handleFetchAllData}
            disabled={blockchain.loading}
            className="px-4 py-2 bg-purple-600 text-white rounded hover:bg-purple-700 disabled:bg-gray-400 transition"
          >
            Get All Data
          </button>
        </div>
      </div>

      {/* Address Input */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Ethereum Address
        </label>
        <input
          type="text"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          placeholder="0x..."
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
        <p className="text-xs text-gray-500 mt-1">
          Default: 0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb0
        </p>
      </div>

      {/* Transaction Lookup */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Transaction Hash (Optional)
        </label>
        <div className="flex gap-2">
          <input
            type="text"
            value={txHash}
            onChange={(e) => setTxHash(e.target.value)}
            placeholder="0x..."
            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
          <button
            onClick={handleGetTransaction}
            disabled={blockchain.loading}
            className="px-4 py-2 bg-orange-600 text-white rounded hover:bg-orange-700 disabled:bg-gray-400 transition"
          >
            Lookup
          </button>
        </div>
      </div>

      {/* Info Box */}
      <div className="p-4 bg-green-50 rounded-lg border border-green-200">
        <h3 className="font-semibold text-green-900 mb-2">✅ Frontend Tatum Integration</h3>
        <ul className="text-sm text-green-800 space-y-1">
          <li>✓ Tatum API key configured in .env.local</li>
          <li>✓ Direct RPC calls to Ethereum mainnet</li>
          <li>✓ Real-time blockchain data</li>
          <li>✓ Gas price estimation</li>
          <li>✓ Balance queries</li>
          <li>✓ Transaction lookup</li>
        </ul>
      </div>
    </div>
  );
};

export default TatumBlockchainTest;
