'use client';

import { useState, useEffect, useMemo, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { motion } from 'framer-motion';
import { ArrowLeft, Send, CheckCircle, ExternalLink, Eye, EyeOff, Wallet, Check, AlertTriangle, Copy, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '@/contexts/AuthContext';
import walletService from '@/lib/api/wallet';
import CoinSelector from '@/components/coins/CoinSelector';
import { CoinInfo } from '@/lib/api/coinmarketcap';
import AssetSelector, { Asset } from '@/components/wallet/AssetSelector';

// Network configurations based on coin symbol
const getAvailableNetworks = (coinSymbol: string) => {
  const symbol = coinSymbol.toUpperCase();
  
  if (symbol === 'BTC') {
    return [
      { id: 'bitcoin', name: 'Bitcoin Network', symbol: 'BTC' },
    ];
  }
  
  if (symbol === 'USDT' || symbol === 'USDC') {
    return [
      { id: 'ethereum', name: 'Ethereum', symbol: 'ETH' },
      { id: 'polygon', name: 'Polygon', symbol: 'MATIC' },
      { id: 'bsc', name: 'BSC', symbol: 'BNB' },
    ];
  }
  
  if (symbol === 'ETH') {
    return [
      { id: 'ethereum', name: 'Ethereum', symbol: 'ETH' },
      { id: 'polygon', name: 'Polygon', symbol: 'MATIC' },
    ];
  }
  
  // Default networks for other coins
  return [
    { id: 'ethereum', name: 'Ethereum', symbol: 'ETH' },
    { id: 'polygon', name: 'Polygon', symbol: 'MATIC' },
    { id: 'bsc', name: 'BSC', symbol: 'BNB' },
  ];
};

function WithdrawPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const [selectedCoin, setSelectedCoin] = useState<CoinInfo | null>(null);
  const [selectedNetwork, setSelectedNetwork] = useState<string>('');
  const [selectedAsset, setSelectedAsset] = useState<Asset | null>(null);
  const [amount, setAmount] = useState('');
  const [toAddress, setToAddress] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [txHash, setTxHash] = useState<string | null>(null);
  const [walletData, setWalletData] = useState<any>(null);
  const [allNetworksData, setAllNetworksData] = useState<Record<string, any>>({});
  const [availableAssets, setAvailableAssets] = useState<Asset[]>([]);

  // Get available networks for selected coin
  const availableNetworks = useMemo(() => {
    if (!selectedCoin) return [];
    return getAvailableNetworks(selectedCoin.symbol);
  }, [selectedCoin]);

  // Reset network when coin changes
  useEffect(() => {
    if (selectedCoin) {
      setSelectedNetwork('');
      setWalletData(null);
      // Auto-select first network if available
      if (availableNetworks.length > 0) {
        setSelectedNetwork(availableNetworks[0].id);
      }
    }
  }, [selectedCoin, availableNetworks]);

  // Load all network balances on mount
  useEffect(() => {
    loadAllNetworksBalances();
  }, []);

  // Load balance when network is selected
  useEffect(() => {
    if (selectedCoin && selectedNetwork) {
      loadBalance();
    }
  }, [selectedCoin, selectedNetwork]);

  const loadAllNetworksBalances = async () => {
    const networks = ['ethereum', 'polygon', 'bsc'];
    const data: Record<string, any> = {};
    
    try {
      console.log('Loading balances for all networks...');
      const results = await Promise.all(
        networks.map(async (network) => {
          try {
            const response = await walletService.getBalance(network);
            console.log(`${network} balance response:`, response);
            if (response.success) {
              // Store the full response, not just response.data
              data[network] = response;
              return { network, success: true, data: response };
            }
            return { network, success: false };
          } catch (error) {
            console.error(`Failed to load ${network} balance:`, error);
            return { network, success: false, error };
          }
        })
      );
      
      console.log('All network balances loaded:', data);
      setAllNetworksData(data);
      buildAvailableAssets(data);
    } catch (error) {
      console.error('Failed to load network balances:', error);
    }
  };

  const buildAvailableAssets = (networksData: Record<string, any>) => {
    const assets: Asset[] = [];
    const gasRequirements = {
      ethereum: { amount: 0.001, symbol: 'ETH' },
      polygon: { amount: 0.01, symbol: 'MATIC' },
      bsc: { amount: 0.0005, symbol: 'BNB' },
    };

    console.log('Building assets from networks data:', networksData);

    Object.entries(networksData).forEach(([network, response]) => {
      // The walletService.getBalance() returns { success: true, data: { blockchain: {...} } }
      // So response is already { success: true, data: {...} }
      const data = response?.data;
      const blockchain = data?.blockchain;
      const walletAddress = data?.walletAddress || data?.address;
      
      console.log(`Processing ${network}:`, { 
        response, 
        data, 
        blockchain,
        walletAddress,
        native: blockchain?.native,
        usdt: blockchain?.usdt
      });
      
      // If no wallet address, skip this network
      if (!walletAddress) {
        console.log(`No wallet address for ${network}`);
        return;
      }
      
      // If blockchain is null, still add placeholders so user knows wallet exists
      if (!blockchain) {
        console.log(`No blockchain data for ${network}, adding placeholders`);
        // Add placeholder assets
        const gasReq = gasRequirements[network as keyof typeof gasRequirements];
        if (gasReq) {
          assets.push({
            symbol: network === 'ethereum' ? 'ETH' : network === 'polygon' ? 'MATIC' : 'BNB',
            name: network === 'ethereum' ? 'Ethereum' : network === 'polygon' ? 'Polygon' : 'Binance Coin',
            balance: 0,
            network,
            type: 'native',
          });
          assets.push({
            symbol: 'USDT',
            name: 'Tether USD',
            balance: 0,
            network,
            type: 'token',
            gasRequired: gasReq.amount,
            gasSymbol: gasReq.symbol,
            hasGas: false,
          });
        }
        return;
      }

      const gasReq = gasRequirements[network as keyof typeof gasRequirements];
      if (!gasReq) return;
      
      // Add native currency asset (show even if 0, but will be disabled)
      if (blockchain.native) {
        const nativeBalance = parseFloat(blockchain.native.balance || '0');
        assets.push({
          symbol: blockchain.native.symbol || (network === 'ethereum' ? 'ETH' : network === 'polygon' ? 'MATIC' : 'BNB'),
          name: network === 'ethereum' ? 'Ethereum' : network === 'polygon' ? 'Polygon' : 'Binance Coin',
          balance: nativeBalance,
          network,
          type: 'native',
        });
        console.log(`Added native asset: ${blockchain.native.symbol} ${nativeBalance} on ${network}`);
      } else {
        // Add placeholder for native currency even if not loaded
        assets.push({
          symbol: network === 'ethereum' ? 'ETH' : network === 'polygon' ? 'MATIC' : 'BNB',
          name: network === 'ethereum' ? 'Ethereum' : network === 'polygon' ? 'Polygon' : 'Binance Coin',
          balance: 0,
          network,
          type: 'native',
        });
      }

      // Add USDT token asset (show even if 0, but will be disabled)
      if (blockchain.usdt) {
        const usdtBalance = parseFloat(blockchain.usdt.balance || '0');
        const nativeBalance = parseFloat(blockchain.native?.balance || '0');
        const hasGas = nativeBalance >= gasReq.amount;
        
        assets.push({
          symbol: 'USDT',
          name: 'Tether USD',
          balance: usdtBalance,
          network,
          type: 'token',
          gasRequired: gasReq.amount,
          gasSymbol: gasReq.symbol,
          hasGas,
        });
        console.log(`Added USDT asset: ${usdtBalance} on ${network}, hasGas: ${hasGas}`);
      } else {
        // Add placeholder for USDT even if not loaded
        const nativeBalance = parseFloat(blockchain.native?.balance || '0');
        const hasGas = nativeBalance >= gasReq.amount;
        
        assets.push({
          symbol: 'USDT',
          name: 'Tether USD',
          balance: 0,
          network,
          type: 'token',
          gasRequired: gasReq.amount,
          gasSymbol: gasReq.symbol,
          hasGas,
        });
      }
    });

    // Sort by balance (highest first)
    assets.sort((a, b) => b.balance - a.balance);
    console.log('Final assets list:', assets);
    setAvailableAssets(assets);
  };

  const loadBalance = async () => {
    if (!selectedNetwork) return;

    try {
      const response = await walletService.getBalance(selectedNetwork);
      if (response.success) {
        setWalletData(response.data);
      }
    } catch (error) {
      console.error('Failed to load balance:', error);
    }
  };

  // Update selected coin/network when asset is selected
  useEffect(() => {
    if (selectedAsset) {
      setSelectedNetwork(selectedAsset.network);
      // Find matching coin or create a basic one
      const coin: CoinInfo = {
        id: 0, // Placeholder ID for temporary coin object
        symbol: selectedAsset.symbol,
        name: selectedAsset.name,
        price: 0,
        change24h: 0,
        change7d: 0,
        marketCap: 0,
        volume24h: 0,
        rank: 0,
        image: '',
      };
      setSelectedCoin(coin);
      // Load wallet data for the selected network to get address
      loadBalanceForNetwork(selectedAsset.network);
    }
  }, [selectedAsset]);

  const loadBalanceForNetwork = async (network: string) => {
    try {
      const response = await walletService.getBalance(network);
      if (response.success) {
        setWalletData(response.data);
      }
    } catch (error) {
      console.error(`Failed to load ${network} balance:`, error);
    }
  };

  const validateAddress = (address: string): boolean => {
    if (!selectedCoin) return false;
    
    const symbol = selectedCoin.symbol.toUpperCase();
    if (symbol === 'BTC') {
      // Bitcoin address validation (simplified)
      return /^[13][a-km-zA-HJ-NP-Z1-9]{25,34}$|^bc1[a-z0-9]{39,59}$/.test(address);
    }
    // Ethereum-style address validation
    return /^0x[a-fA-F0-9]{40}$/.test(address);
  };

  const getAvailableBalance = () => {
    if (selectedAsset) {
      return selectedAsset.balance;
    }
    
    if (!selectedCoin || !walletData?.blockchain) return user?.availableBalance || 0;
    
    const tokenKey = selectedCoin.symbol.toLowerCase();
    if (walletData.blockchain[tokenKey]) {
      return parseFloat(walletData.blockchain[tokenKey].balance || '0');
    }
    if (walletData.blockchain.native) {
      return parseFloat(walletData.blockchain.native.balance || '0');
    }
    return user?.availableBalance || 0;
  };

  const handleSend = async () => {
    const amountNum = parseFloat(amount);
    
    if (!amount || amountNum <= 0) {
      toast.error('Enter valid amount');
      return;
    }

    if (!toAddress || !validateAddress(toAddress)) {
      toast.error('Invalid recipient address');
      return;
    }

    if (!password) {
      toast.error('Password required');
      return;
    }

    if (!selectedCoin || !selectedNetwork) {
      toast.error('Please select coin and network');
        return;
      }

      const available = getAvailableBalance();
      if (available < amountNum) {
      toast.error('Insufficient balance');
      return;
      }

    try {
      setLoading(true);
      
      // Determine currency type from selected asset
      const currency = selectedAsset?.type === 'token' ? 'usdt' : 'native';
      const network = selectedAsset?.network || selectedNetwork;
      
      // Check gas requirements for tokens
      if (selectedAsset?.type === 'token' && !selectedAsset.hasGas) {
        toast.error(
          `Insufficient ${selectedAsset.gasSymbol} for gas fees. You need at least ${selectedAsset.gasRequired} ${selectedAsset.gasSymbol}.`,
          { duration: 5000 }
        );
        setLoading(false);
        return;
      }
      
      const response = await walletService.sendBlockchain({
        toAddress,
        amount: amountNum,
        network,
        currency,
        password
      });

      if (response.success) {
          setTxHash(response.data.txHash);
          toast.success('Transaction sent successfully!');
        setAmount('');
        setToAddress('');
        setPassword('');
        await loadAllNetworksBalances(); // Reload all balances
      } else {
        const errorMsg = response.message || 'Transaction failed';
        // Show detailed error if available
        if (errorMsg.includes('Insufficient native currency')) {
          toast.error(errorMsg, { duration: 6000 });
        } else {
          toast.error(errorMsg);
        }
      }
    } catch (error: any) {
      const errorMessage = error?.response?.data?.message || error?.message || 'Transaction failed';
      
      // Show detailed gas error if available
      if (errorMessage.includes('Insufficient native currency') || errorMessage.includes('gas fees')) {
        const errorData = error?.response?.data;
        if (errorData?.solution) {
          toast.error(
            <div>
              <p className="font-semibold">{errorMessage}</p>
              <p className="text-sm mt-1">{errorData.solution}</p>
            </div>,
            { duration: 8000 }
          );
        } else {
          toast.error(errorMessage, { duration: 6000 });
        }
      } else {
        toast.error(errorMessage);
      }
    } finally {
      setLoading(false);
    }
  };

  const maxAmount = getAvailableBalance();
  const getExplorerUrl = (hash: string) => {
    if (selectedNetwork === 'ethereum') return `https://etherscan.io/tx/${hash}`;
    if (selectedNetwork === 'polygon') return `https://polygonscan.com/tx/${hash}`;
    if (selectedNetwork === 'bsc') return `https://bscscan.com/tx/${hash}`;
    if (selectedNetwork === 'tron') return `https://tronscan.org/#/transaction/${hash}`;
    return `https://etherscan.io/tx/${hash}`;
  };

  return (
    <DashboardLayout>
      <div className="max-w-2xl mx-auto p-4 md:p-6 space-y-6">
        {/* Header with Back Button */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-4"
        >
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => router.back()}
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 transition-colors"
          >
            <ArrowLeft className="w-5 h-5 text-white" />
          </motion.button>
          <h1 className="text-2xl font-bold text-white">Withdraw</h1>
        </motion.div>

        {/* Main Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="card p-6 md:p-8 space-y-6"
        >
          {/* Success Message */}
        {txHash && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="card p-4 border-green-500/30 bg-green-500/10"
            >
              <div className="flex items-start gap-3">
                <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                  <p className="font-semibold text-green-400 mb-2">Transaction Sent!</p>
                  <p className="text-white font-mono text-sm break-all mb-2">{txHash}</p>
                <a
                  href={getExplorerUrl(txHash)}
                  target="_blank"
                  rel="noopener noreferrer"
                    className="text-[#0EA5E9] hover:text-[#3B82F6] text-sm flex items-center gap-1"
                >
                  View on Explorer <ExternalLink className="w-4 h-4" />
                </a>
              </div>
            </div>
            </motion.div>
          )}

          {/* Asset Selection - Show available assets from blockchain */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-3">
              Select Asset to Send
            </label>
            <AssetSelector
              assets={availableAssets}
              selectedAsset={selectedAsset}
              onSelectAsset={setSelectedAsset}
            />
            
            {selectedAsset && selectedAsset.type === 'token' && !selectedAsset.hasGas && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-3 p-4 rounded-xl bg-yellow-500/10 border border-yellow-500/30"
              >
                <div className="flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 text-yellow-400 flex-shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-yellow-400 mb-2">
                      Gas Fees Required
                    </p>
                    <div className="space-y-3 text-xs text-gray-300">
                      <p>
                        <strong>Why you need {selectedAsset.gasSymbol}:</strong> To send tokens like {selectedAsset.symbol} on the blockchain, 
                        you must pay transaction fees (called "gas") in the network's native currency ({selectedAsset.gasSymbol}).
                      </p>
                      <p>
                        <strong>What you need:</strong> Deposit at least <strong className="text-yellow-400">{selectedAsset.gasRequired} {selectedAsset.gasSymbol}</strong> to your {selectedAsset.network.toUpperCase()} wallet.
                      </p>
                      
                      {/* Wallet Address Display */}
                      {(() => {
                        // Get address from walletData or allNetworksData
                        const networkData = allNetworksData[selectedAsset.network];
                        const address = walletData?.walletAddress || walletData?.address || 
                                       networkData?.data?.walletAddress || networkData?.data?.address ||
                                       networkData?.walletAddress || networkData?.address;
                        
                        return address ? (
                          <div className="mt-3 p-3 bg-black/20 rounded-lg border border-yellow-500/20">
                            <p className="text-xs text-gray-400 mb-2">Your {selectedAsset.network.toUpperCase()} Wallet Address:</p>
                            <div className="flex items-center gap-2">
                              <code className="flex-1 text-xs font-mono text-white bg-black/30 px-2 py-1.5 rounded break-all">
                                {address}
                              </code>
                              <motion.button
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                                onClick={() => {
                                  navigator.clipboard.writeText(address);
                                  toast.success('Address copied to clipboard!');
                                }}
                                className="px-3 py-1.5 bg-yellow-500/20 hover:bg-yellow-500/30 text-yellow-400 rounded text-xs font-medium flex items-center gap-1"
                              >
                                <Copy className="w-3 h-3" />
                                Copy
                              </motion.button>
                            </div>
                            <p className="text-xs text-gray-400 mt-2">
                              ⚠️ When sending from Binance, use <strong>{selectedAsset.network.toUpperCase()} (BEP20)</strong> network!
                            </p>
                          </div>
                        ) : (
                          <div className="mt-2">
                            <button
                              onClick={() => loadBalanceForNetwork(selectedAsset.network)}
                              className="text-xs text-yellow-400 hover:text-yellow-300 underline"
                            >
                              Click to load your wallet address
                            </button>
                          </div>
                        );
                      })()}
                      
                      <div className="mt-3 p-2 bg-blue-500/10 rounded border border-blue-500/20">
                        <p className="text-xs font-semibold text-blue-400 mb-1">Quick Steps:</p>
                        <ol className="text-xs text-gray-300 space-y-1 list-decimal list-inside">
                          <li>Copy your wallet address above</li>
                          <li>Go to Binance → Buy BNB (or use another exchange)</li>
                          <li>Withdraw BNB to your address (Network: BSC/BEP20)</li>
                          <li>Wait 5-30 minutes for confirmation</li>
                          <li>Come back and send your USDT!</li>
                        </ol>
                      </div>
                      
                      <p className="text-gray-400 italic text-xs mt-2">
                        This is how all blockchain networks work - you cannot send tokens without native currency for gas fees.
                      </p>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </div>

          {/* Network Selection - Only show if coin is selected */}
          {selectedCoin && availableNetworks.length > 0 && (
          <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              transition={{ duration: 0.3 }}
            >
              <label className="block text-sm font-medium text-gray-300 mb-3">
                Select Network
                </label>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {availableNetworks.map((network) => (
                  <motion.button
                    key={network.id}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setSelectedNetwork(network.id)}
                    className={`p-4 rounded-xl border transition-all text-left ${
                      selectedNetwork === network.id
                        ? 'bg-[#0EA5E9]/20 border-[#0EA5E9] text-white'
                        : 'bg-white/5 border-white/10 text-gray-400 hover:border-white/20'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-medium">{network.name}</span>
                      {selectedNetwork === network.id && (
                        <CheckCircle className="w-5 h-5 text-[#0EA5E9]" />
                      )}
                </div>
                  </motion.button>
                ))}
              </div>
            </motion.div>
            )}

          {/* Form Fields - Only show if asset is selected */}
          {selectedAsset && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="space-y-6"
            >
              {/* Amount */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Amount ({selectedAsset.symbol})
              </label>
              <div className="relative">
                <input
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                    placeholder="0.00"
                  max={maxAmount}
                    step="0.01"
                    className="input text-2xl font-bold"
                />
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                  onClick={() => setAmount(maxAmount.toString())}
                    className="absolute right-4 top-1/2 -translate-y-1/2 px-3 py-1 bg-[#0EA5E9]/20 hover:bg-[#0EA5E9]/30 text-[#0EA5E9] rounded-xl text-sm font-medium transition-colors"
                >
                  MAX
                  </motion.button>
              </div>
                <p className="text-xs text-gray-400 mt-1">
                  Available: {maxAmount.toFixed(4)} {selectedAsset.symbol}
              </p>
            </div>

              {/* Recipient Address */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Recipient Address
              </label>
              <input
                type="text"
                value={toAddress}
                onChange={(e) => setToAddress(e.target.value)}
                  placeholder={selectedAsset.symbol.toUpperCase() === 'BTC' ? 'Bitcoin address...' : '0x...'}
                  className={`input font-mono ${
                  toAddress && !validateAddress(toAddress)
                      ? 'border-red-500/50 focus:border-red-500'
                      : ''
                }`}
              />
              {toAddress && !validateAddress(toAddress) && (
                  <p className="text-xs text-red-400 mt-1">Invalid address format</p>
              )}
            </div>

              {/* Password */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Password
              </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="input pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white transition-colors"
                  >
                    {showPassword ? (
                      <EyeOff className="w-5 h-5" />
                    ) : (
                      <Eye className="w-5 h-5" />
                      )}
                  </button>
                </div>
              </div>

              {/* Send Button */}
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
                onClick={handleSend}
              disabled={
                !amount || 
                !toAddress || 
                !validateAddress(toAddress) || 
                  !password ||
                parseFloat(amount) <= 0 ||
                  parseFloat(amount) > maxAmount ||
                  loading ||
                  (selectedAsset?.type === 'token' && !selectedAsset.hasGas)
              }
                className="w-full py-4 bg-gradient-to-r from-[#0EA5E9] to-[#3B82F6] text-white rounded-xl font-semibold shadow-lg shadow-[#0EA5E9]/30 hover:shadow-xl hover:shadow-[#0EA5E9]/40 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Sending...
                  </>
                ) : selectedAsset?.type === 'token' && !selectedAsset.hasGas ? (
                  <>
                    <AlertTriangle className="w-5 h-5" />
                    Need {selectedAsset.gasRequired} {selectedAsset.gasSymbol} for Gas
                  </>
                ) : (
                  <>
                    <Send className="w-5 h-5" />
                    Send {selectedAsset.symbol}
                  </>
                )}
            </motion.button>
          </motion.div>
          )}

          {/* Empty State - No asset selected */}
          {!selectedAsset && availableAssets.length === 0 && (
            <div className="text-center py-12">
              <Send className="w-16 h-16 text-gray-600 mx-auto mb-4" />
              <p className="text-white mb-2">No assets available</p>
              <p className="text-sm text-gray-400">
                Deposit funds to your wallet to get started
              </p>
            </div>
          )}
          
          {!selectedAsset && availableAssets.length > 0 && (
            <div className="text-center py-8">
              <p className="text-white mb-2">Select an asset above to send</p>
              <p className="text-sm text-gray-400">
                Choose from your available assets
              </p>
            </div>
          )}
          </motion.div>
      </div>
    </DashboardLayout>
  );
}

export default function WithdrawPage() {
  return (
    <Suspense fallback={
      <DashboardLayout>
        <div className="max-w-2xl mx-auto p-4 md:p-6">
          <div className="card p-6 text-center">
            <RefreshCw className="w-8 h-8 animate-spin text-[#0EA5E9] mx-auto mb-4" />
            <p className="text-gray-400">Loading...</p>
          </div>
        </div>
      </DashboardLayout>
    }>
      <WithdrawPageContent />
    </Suspense>
  );
}
