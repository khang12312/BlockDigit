const { ethers } = require('ethers');
const { Web3 } = require('web3');
const axios = require('axios');

/**
 * Blockchain Service
 * Handles all blockchain operations using Tatum API (Primary), Alchemy and Infura (Fallback)
 */
class BlockchainService {
    constructor() {
        // Tatum API Configuration
        this.tatumApiKey = process.env.NODE_ENV === 'production' 
            ? process.env.TATUM_API_KEY_MAINNET 
            : process.env.TATUM_API_KEY_TESTNET;
        this.tatumBaseUrl = process.env.TATUM_BASE_URL || 'https://api.tatum.io/v3';
        
        // Network configurations (define first so it can be used in provider creation)
        this.networks = {
            ethereum: {
                chainId: 1,
                name: 'Ethereum Mainnet',
                symbol: 'ETH',
                decimals: 18
            },
            polygon: {
                chainId: 137,
                name: 'Polygon Mainnet',
                symbol: 'MATIC',
                decimals: 18
            },
            bsc: {
                chainId: 56,
                name: 'BSC Mainnet',
                symbol: 'BNB',
                decimals: 18
            },
            sepolia: {
                chainId: 11155111,
                name: 'Sepolia Testnet',
                symbol: 'ETH',
                decimals: 18
            }
        };

        // Tatum RPC Gateway URLs (using standard format)
        const tatumRpcBase = (network, isTestnet = false) => {
            if (!this.tatumApiKey) return null;
            
            // Tatum RPC Gateway format: https://{network}.gateway.tatum.io/{api-key}
            // Alternative format if above doesn't work: https://x-api-key:{api-key}@{network}.gateway.tatum.io
            const testnetSuffix = isTestnet ? '-testnet' : '';
            const gateways = {
                ethereum: `https://ethereum${testnetSuffix}.gateway.tatum.io/${this.tatumApiKey}`,
                polygon: `https://polygon${testnetSuffix}.gateway.tatum.io/${this.tatumApiKey}`,
                bsc: `https://bsc${testnetSuffix}.gateway.tatum.io/${this.tatumApiKey}`,
                sepolia: `https://ethereum-sepolia.gateway.tatum.io/${this.tatumApiKey}`
            };
            return gateways[network] || gateways.ethereum;
        };

        // Tatum Providers (Primary) - Using RPC Gateway with API key
        const createTatumProvider = (network, isTestnet = false) => {
            const url = tatumRpcBase(network, isTestnet);
            if (!url) return null;
            try {
                // Create provider with timeout and retry settings
                const networkConfig = this.networks[network] || { chainId: 1 };
                const provider = new ethers.JsonRpcProvider(url, {
                    name: network,
                    chainId: networkConfig.chainId,
                    // Disable automatic network detection to prevent retry loops
                    skipFetchSetup: false
                });
                
                // Set static network to avoid detection failures
                if (networkConfig.chainId) {
                    provider._network = provider._network || {
                        name: network,
                        chainId: networkConfig.chainId
                    };
                }
                
                // Suppress console warnings from ethers.js internal retry mechanism
                const originalEmit = provider.emit;
                provider.emit = function(event, ...args) {
                    // Suppress "failed to detect network" retry messages
                    if (event === 'error') {
                        const error = args[0];
                        const errorMsg = error?.message || String(error || '');
                        // Suppress these specific errors that cause spam
                        if (errorMsg.includes('failed to detect network') || 
                            errorMsg.includes('404') ||
                            errorMsg.includes('Resource not found') ||
                            errorMsg.includes('402') ||
                            errorMsg.includes('Payment Required')) {
                            return false; // Don't emit the error
                        }
                    }
                    return originalEmit.apply(this, [event, ...args]);
                };
                
                return provider;
            } catch (error) {
                // Silent fail - provider will be created lazily if needed
                return null;
            }
        };

        this.tatumProviders = {
            ethereum: createTatumProvider('ethereum', false),
            polygon: createTatumProvider('polygon', false),
            bsc: createTatumProvider('bsc', false),
            sepolia: createTatumProvider('sepolia', true)
        };

        // Alchemy Providers (Fallback)
        this.alchemyProviders = {
            ethereum: process.env.ALCHEMY_ETH_MAINNET ? new ethers.JsonRpcProvider(process.env.ALCHEMY_ETH_MAINNET) : null,
            polygon: process.env.ALCHEMY_POLYGON_MAINNET ? new ethers.JsonRpcProvider(process.env.ALCHEMY_POLYGON_MAINNET) : null
        };

        // Infura Providers (Fallback)
        this.infuraProviders = {
            ethereum: process.env.INFURA_MAINNET_URL ? new ethers.JsonRpcProvider(process.env.INFURA_MAINNET_URL) : null,
            polygon: process.env.INFURA_POLYGON_URL ? new ethers.JsonRpcProvider(process.env.INFURA_POLYGON_URL) : null,
            sepolia: process.env.INFURA_SEPOLIA_URL ? new ethers.JsonRpcProvider(process.env.INFURA_SEPOLIA_URL) : null
        };

        // Public RPC fallbacks (final tier) - Use more reliable free RPC endpoints
        this.publicRpcUrls = {
            ethereum: process.env.ETHEREUM_RPC_URL || 'https://eth.llamarpc.com',
            polygon: process.env.POLYGON_RPC_URL || 'https://polygon-rpc.com',
            bsc: process.env.BSC_RPC_URL || 'https://bsc-dataseed1.binance.org',
            sepolia: process.env.SEPOLIA_RPC_URL || 'https://ethereum-sepolia-rpc.publicnode.com'
        };
        this.publicProviders = {};
        this.failedProviders = new Set(); // Track providers that have failed

        // Web3 instances for legacy support (using Tatum RPC)
        const ethereumRpc = tatumRpcBase('ethereum', false);
        const polygonRpc = tatumRpcBase('polygon', false);
        const bscRpc = tatumRpcBase('bsc', false);
        
        this.web3Instances = {
            ethereum: ethereumRpc ? new Web3(ethereumRpc) : null,
            polygon: polygonRpc ? new Web3(polygonRpc) : null,
            bsc: bscRpc ? new Web3(bscRpc) : null
        };

        // Log Tatum configuration status
        if (this.tatumApiKey) {
            const keyType = process.env.NODE_ENV === 'production' ? 'MAINNET' : 'TESTNET';
            console.log(`✅ Tatum API configured (${keyType}): ${this.tatumApiKey.substring(0, 20)}...`);
            console.log(`✅ Tatum RPC Gateway: Ready for all networks`);
        } else {
            console.warn('⚠️  Tatum API key not configured. Using fallback providers only.');
        }
    }

    /**
     * Get provider for a specific network
     * Priority: Tatum > Alchemy (optional) > Infura (optional) > Public RPC (free fallback)
     * @param {string} network - Network name (ethereum, polygon, bsc, sepolia)
     * @param {boolean} useBackup - Use fallback providers if Tatum fails
     * @returns {ethers.Provider}
     */
    getProvider(network = 'ethereum', useBackup = false) {
        // Always try Tatum first (primary provider)
        if (!useBackup && this.tatumProviders[network]) {
            return this.tatumProviders[network];
        }

        // Optional fallbacks (only if configured and useBackup is true)
        if (useBackup) {
        if (this.alchemyProviders[network]) {
            return this.alchemyProviders[network];
        }

        if (this.infuraProviders[network]) {
            return this.infuraProviders[network];
        }

            // Public RPC fallback (always available, free)
            if (this.publicRpcUrls[network]) {
                if (!this.publicProviders[network]) {
                    try {
                        const networkConfig = this.networks[network] || { chainId: 1 };
                    this.publicProviders[network] = new ethers.JsonRpcProvider(this.publicRpcUrls[network], {
                        name: network,
                            chainId: networkConfig.chainId
                        });
                        // Set static network to avoid detection issues
                        if (networkConfig.chainId) {
                            this.publicProviders[network]._network = {
                                name: network,
                                chainId: networkConfig.chainId
                            };
                        }
                    } catch (error) {
                        // If provider creation fails, return null and try another network
                        return null;
                    }
                }
            return this.publicProviders[network];
        }
        }

        // If no backup requested and Tatum is not available, return null
        if (!useBackup && !this.tatumProviders[network]) {
            return null;
        }

        // As an absolute fallback, try Ethereum mainnet defaults if available
        if (network !== 'ethereum' && useBackup) {
            return this.getProvider('ethereum', useBackup);
        }

        return null;
    }

    async executeWithProvider(network, action) {
        let provider = this.getProvider(network, false);
        let lastError = null;
        const providerKey = `tatum-${network}`;
        
        // Skip if this provider has failed recently (avoid spam)
        if (this.failedProviders.has(providerKey)) {
            provider = null; // Skip to fallback immediately
            console.log(`⚠️  Skipping Tatum provider for ${network} (marked as failed)`);
        }
        
        // Try primary provider (Tatum)
        if (provider) {
            try {
                // Increased timeout for transaction sending (30 seconds)
                const result = await Promise.race([
                    action(provider),
                    new Promise((_, reject) => 
                        setTimeout(() => reject(new Error('Provider timeout after 30 seconds')), 30000)
                    )
                ]);
                // If successful, remove from failed list
                this.failedProviders.delete(providerKey);
                return result;
            } catch (primaryError) {
                lastError = primaryError;
                const errorMsg = primaryError.message || String(primaryError);
                
                // Log the actual error for debugging
                console.error(`❌ Tatum provider error [${network}]:`, {
                    message: errorMsg,
                    code: primaryError.code,
                    reason: primaryError.reason
                });
                
                // Mark provider as failed if it's a 402 (Payment Required) or persistent error
                if (errorMsg.includes('402') || errorMsg.includes('Payment Required') || 
                    errorMsg.includes('SERVER_ERROR') || errorMsg.includes('timeout') ||
                    errorMsg.includes('insufficient funds for intrinsic transaction cost')) {
                    this.failedProviders.add(providerKey);
                    console.log(`⚠️  Marked Tatum provider as failed for ${network}`);
                }
            }
        }

        // Try fallback providers (Alchemy, Infura, Public RPC)
        const fallbackKey = `fallback-${network}`;
        if (!this.failedProviders.has(fallbackKey)) {
            const fallbackProvider = this.getProvider(network, true);
            if (fallbackProvider && fallbackProvider !== provider) {
                console.log(`🔄 Trying fallback provider for ${network}...`);
                try {
                    // Increased timeout for fallback (30 seconds)
                    const result = await Promise.race([
                        action(fallbackProvider),
                        new Promise((_, reject) => 
                            setTimeout(() => reject(new Error('Fallback provider timeout after 30 seconds')), 30000)
                        )
                    ]);
                    // If successful, remove from failed list
                    this.failedProviders.delete(fallbackKey);
                    console.log(`✅ Fallback provider succeeded for ${network}`);
                    return result;
                } catch (fallbackError) {
                    lastError = fallbackError;
                    const errorMsg = fallbackError.message || String(fallbackError);
                    
                    console.error(`❌ Fallback provider error [${network}]:`, {
                        message: errorMsg,
                        code: fallbackError.code
                    });
                    
                    // Mark as failed if it's a server error
                    if (errorMsg.includes('500') || errorMsg.includes('SERVER_ERROR') || 
                        errorMsg.includes('timeout') || errorMsg.includes('ECONNREFUSED')) {
                        this.failedProviders.add(fallbackKey);
                        // Clear after 5 minutes to retry
                        setTimeout(() => {
                            this.failedProviders.delete(fallbackKey);
                            console.log(`🔄 Cleared fallback provider failure flag for ${network}`);
                        }, 5 * 60 * 1000);
                    }
                }
            } else {
                console.warn(`⚠️  No fallback provider available for ${network}`);
            }
        } else {
            console.log(`⚠️  Skipping fallback provider for ${network} (marked as failed)`);
        }

        // If all providers failed, provide detailed error
        if (lastError) {
            const errorMsg = lastError.message || String(lastError);
            
            // Provide specific error messages
            if (errorMsg.includes('402') || errorMsg.includes('Payment Required')) {
                throw new Error('Tatum API requires a paid plan for sending transactions. Please configure Alchemy or Infura as fallback providers in your .env file, or upgrade your Tatum plan.');
            } else if (errorMsg.includes('insufficient funds')) {
                throw new Error('Insufficient balance for transaction. Please ensure you have enough funds for the amount plus gas fees.');
            } else if (errorMsg.includes('timeout')) {
                throw new Error('Transaction timeout. The blockchain network may be congested. Please try again later.');
            } else if (errorMsg.includes('nonce')) {
                throw new Error('Transaction nonce error. Please wait a few seconds and try again.');
            } else {
                // Include the original error for debugging
                throw new Error(`Transaction failed: ${errorMsg}. Network: ${network}`);
            }
        }

        // If no provider available at all
        throw new Error(`No RPC provider available for ${network}. Please configure Tatum API key or fallback providers (Alchemy/Infura) in your .env file.`);
    }

    /**
     * Make Tatum API request
     * @param {string} endpoint - API endpoint
     * @param {string} method - HTTP method
     * @param {Object} data - Request data
     * @returns {Promise<Object>} API response
     */
    async tatumRequest(endpoint, method = 'GET', data = null) {
        try {
            const config = {
                method,
                url: `${this.tatumBaseUrl}${endpoint}`,
                headers: {
                    'x-api-key': this.tatumApiKey,
                    'Content-Type': 'application/json'
                }
            };

            if (data && (method === 'POST' || method === 'PUT')) {
                config.data = data;
            }

            const response = await axios(config);
            return {
                success: true,
                data: response.data
            };
        } catch (error) {
            // Only log non-404 errors to reduce spam
            if (error.response?.status !== 404) {
            console.error('Tatum API error:', error.response?.data || error.message);
            }
            return {
                success: false,
                error: error.response?.data?.message || error.message
            };
        }
    }

    /**
     * Create a new wallet
     * @returns {Object} Wallet details
     */
    createWallet() {
        const wallet = ethers.Wallet.createRandom();
        return {
            address: wallet.address,
            privateKey: wallet.privateKey,
            mnemonic: wallet.mnemonic.phrase
        };
    }

    /**
     * Encrypt private key for storage
     * @param {string} privateKey - Private key to encrypt
     * @param {string} password - Encryption password
     * @returns {Promise<string>} Encrypted JSON
     */
    async encryptPrivateKey(privateKey, password) {
        const wallet = new ethers.Wallet(privateKey);
        return await wallet.encrypt(password);
    }

    /**
     * Decrypt private key
     * @param {string} encryptedJson - Encrypted wallet JSON
     * @param {string} password - Decryption password
     * @returns {Promise<Object>} Wallet instance
     */
    async decryptPrivateKey(encryptedJson, password) {
        return await ethers.Wallet.fromEncryptedJson(encryptedJson, password);
    }

    /**
     * Get wallet balance
     * @param {string} address - Wallet address
     * @param {string} network - Network name
     * @returns {Promise<Object>} Balance details
     */
    async getBalance(address, network = 'ethereum') {
        try {
            // Use RPC provider directly (more reliable than Tatum API endpoint)
            // Tatum RPC Gateway is faster and more reliable for balance checks
            return await this.executeWithProvider(network, async (provider) => {
                try {
                    const balance = await Promise.race([
                        provider.getBalance(address),
                        new Promise((_, reject) => 
                            setTimeout(() => reject(new Error('Balance check timeout')), 6000)
                        )
                    ]);
                const balanceInEther = ethers.formatEther(balance);

                return {
                    success: true,
                    address,
                    network,
                    balance: balanceInEther,
                    balanceWei: balance.toString(),
                    symbol: this.networks[network].symbol,
                        provider: 'rpc'
                };
                } catch (providerError) {
                    // If provider fails, let executeWithProvider try fallback
                    throw providerError;
                }
            });
        } catch (error) {
            // Only log errors that aren't expected (like provider unavailability)
            const errorMsg = error.message || String(error);
            if (!errorMsg.includes('timeout') && 
                !errorMsg.includes('402') && 
                !errorMsg.includes('No provider available')) {
                // Silent error handling - return graceful failure
            }
            return {
                success: false,
                address,
                network,
                balance: '0',
                balanceWei: '0',
                symbol: this.networks[network]?.symbol || 'ETH',
                error: 'Unable to fetch balance. Network may be temporarily unavailable.'
            };
        }
    }

    /**
     * Get token balance (ERC-20)
     * @param {string} walletAddress - Wallet address
     * @param {string} tokenAddress - Token contract address
     * @param {string} network - Network name
     * @returns {Promise<Object>} Token balance
     */
    async getTokenBalance(walletAddress, tokenAddress, network = 'ethereum') {
        try {
            return await this.executeWithProvider(network, async (provider) => {
                const abi = [
                    'function balanceOf(address owner) view returns (uint256)',
                    'function decimals() view returns (uint8)',
                    'function symbol() view returns (string)'
                ];

                const contract = new ethers.Contract(tokenAddress, abi, provider);
                const balance = await contract.balanceOf(walletAddress);
                const decimals = await contract.decimals();
                const symbol = await contract.symbol();

                const balanceFormatted = ethers.formatUnits(balance, decimals);

                return {
                    success: true,
                    walletAddress,
                    tokenAddress,
                    balance: balanceFormatted,
                    balanceRaw: balance.toString(),
                    decimals,
                    symbol,
                    network
                };
            });
        } catch (error) {
            // Silent error handling - return graceful failure
            const errorMsg = error.message || String(error);
            if (!errorMsg.includes('timeout') && 
                !errorMsg.includes('402') && 
                !errorMsg.includes('No provider available')) {
                // Only log unexpected errors
            }
            return {
                success: false,
                walletAddress,
                tokenAddress,
                balance: '0',
                balanceRaw: '0',
                error: 'Unable to fetch token balance. Network may be temporarily unavailable.'
            };
        }
    }

    /**
     * Get transaction details
     * @param {string} txHash - Transaction hash
     * @param {string} network - Network name
     * @returns {Promise<Object>} Transaction details
     */
    async getTransaction(txHash, network = 'ethereum') {
        try {
            // Try Tatum API first
            if (this.tatumApiKey) {
                const chainMap = {
                    ethereum: 'ethereum',
                    polygon: 'polygon',
                    bsc: 'bsc',
                    sepolia: 'ethereum-sepolia'
                };
                const chain = chainMap[network] || 'ethereum';
                
                const result = await this.tatumRequest(`/blockchain/transaction/${chain}/${txHash}`, 'GET');
                if (result.success && result.data) {
                    return {
                        success: true,
                        transaction: result.data,
                        receipt: result.data,
                        status: result.data.status || 'pending',
                        provider: 'tatum'
                    };
                }
            }

            // Fallback to RPC provider
            const provider = this.getProvider(network);
            const tx = await provider.getTransaction(txHash);
            const receipt = await provider.getTransactionReceipt(txHash);
            
            return {
                success: true,
                transaction: tx,
                receipt: receipt,
                status: receipt ? (receipt.status === 1 ? 'success' : 'failed') : 'pending',
                provider: 'rpc'
            };
        } catch (error) {
            console.error('Get transaction error:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    /**
     * Send native currency (ETH, MATIC, BNB)
     * @param {string} fromPrivateKey - Sender's private key
     * @param {string} toAddress - Recipient address
     * @param {string} amount - Amount to send (in ether)
     * @param {string} network - Network name
     * @returns {Promise<Object>} Transaction result
     */
    async sendNativeCurrency(fromPrivateKey, toAddress, amount, network = 'ethereum') {
        try {
            return await this.executeWithProvider(network, async (provider) => {
                const wallet = new ethers.Wallet(fromPrivateKey, provider);
                
                // Validate address format
                if (!ethers.isAddress(toAddress)) {
                    throw new Error(`Invalid recipient address: ${toAddress}`);
                }

                // Check balance before sending
                const balance = await provider.getBalance(wallet.address);
                const amountWei = ethers.parseEther(amount);
                
                if (balance < amountWei) {
                    const balanceFormatted = ethers.formatEther(balance);
                    throw new Error(`Insufficient balance. Available: ${balanceFormatted} ${this.networks[network]?.symbol || 'ETH'}, Required: ${amount} ${this.networks[network]?.symbol || 'ETH'}`);
                }

                // Estimate gas before sending
                let gasEstimate;
                try {
                    gasEstimate = await provider.estimateGas({
                        from: wallet.address,
                        to: toAddress,
                        value: amountWei
                    });
                } catch (gasError) {
                    console.error('Gas estimation error:', gasError);
                    // Continue anyway, let the transaction fail with better error
                }

                // Get current nonce
                const nonce = await provider.getTransactionCount(wallet.address, 'pending');
                
                // Get fee data
                let feeData;
                try {
                    feeData = await provider.getFeeData();
                } catch (feeError) {
                    console.warn('Failed to get fee data, using defaults:', feeError.message);
                    feeData = { gasPrice: null, maxFeePerGas: null, maxPriorityFeePerGas: null };
                }

                // Build transaction
                const txRequest = {
                    to: toAddress,
                    value: amountWei,
                    nonce: nonce
                };

                // Add gas settings based on network type (EIP-1559 or legacy)
                if (feeData.maxFeePerGas && feeData.maxPriorityFeePerGas) {
                    // EIP-1559 transaction
                    txRequest.maxFeePerGas = feeData.maxFeePerGas;
                    txRequest.maxPriorityFeePerGas = feeData.maxPriorityFeePerGas;
                    if (gasEstimate) {
                        txRequest.gasLimit = gasEstimate;
                    }
                } else if (feeData.gasPrice) {
                    // Legacy transaction
                    txRequest.gasPrice = feeData.gasPrice;
                    if (gasEstimate) {
                        txRequest.gasLimit = gasEstimate;
                    }
                }

                console.log(`[${network}] Sending ${amount} ${this.networks[network]?.symbol || 'ETH'} from ${wallet.address} to ${toAddress}`);
                console.log(`Transaction params:`, {
                    nonce,
                    gasEstimate: gasEstimate?.toString(),
                    maxFeePerGas: feeData.maxFeePerGas?.toString(),
                    gasPrice: feeData.gasPrice?.toString()
                });

                // Send transaction
                const tx = await wallet.sendTransaction(txRequest);
                console.log(`✅ Transaction broadcasted: ${tx.hash} on ${network}`);

                // Wait for confirmation (with longer timeout for blockchain)
                const receipt = await Promise.race([
                    tx.wait(),
                    new Promise((_, reject) => 
                        setTimeout(() => reject(new Error('Transaction confirmation timeout after 60 seconds')), 60000)
                    )
                ]);

                if (!receipt || receipt.status === 0) {
                    throw new Error(`Transaction failed on blockchain. Hash: ${tx.hash}`);
                }

                return {
                    success: true,
                    txHash: tx.hash,
                    from: wallet.address,
                    to: toAddress,
                    amount,
                    network,
                    receipt,
                    gasUsed: receipt.gasUsed?.toString(),
                    blockNumber: receipt.blockNumber
                };
            });
        } catch (error) {
            console.error(`❌ Send native currency error [${network}]:`, {
                message: error.message,
                code: error.code,
                reason: error.reason,
                data: error.data
            });
            
            // Provide more helpful error messages
            let errorMessage = error.message || 'Unknown error occurred';
            
            if (error.message?.includes('insufficient funds') || error.message?.includes('Insufficient balance')) {
                errorMessage = `Insufficient balance. ${error.message}`;
            } else if (error.message?.includes('nonce') || error.code === 'NONCE_EXPIRED') {
                errorMessage = 'Transaction nonce error. Please try again in a few seconds.';
            } else if (error.message?.includes('timeout')) {
                errorMessage = 'Transaction timeout. The network may be congested. Please try again.';
            } else if (error.message?.includes('402') || error.message?.includes('Payment Required')) {
                errorMessage = 'Tatum API requires a paid plan for sending transactions. Please configure fallback RPC providers (Alchemy/Infura) or upgrade your Tatum plan.';
            } else if (error.message?.includes('replacement transaction underpriced')) {
                errorMessage = 'A transaction with the same nonce is already pending. Please wait for it to confirm or increase gas price.';
            } else if (error.code === 'UNPREDICTABLE_GAS_LIMIT') {
                errorMessage = 'Cannot estimate gas. The transaction may fail. Please check the recipient address and ensure you have sufficient balance.';
            } else if (error.code === 'ACTION_REJECTED' || error.reason === 'user rejected') {
                errorMessage = 'Transaction was rejected.';
            }
            
            return {
                success: false,
                error: errorMessage,
                errorCode: error.code,
                errorReason: error.reason
            };
        }
    }

    /**
     * Send ERC-20 tokens
     * @param {string} fromPrivateKey - Sender's private key
     * @param {string} toAddress - Recipient address
     * @param {string} tokenAddress - Token contract address
     * @param {string} amount - Amount to send
     * @param {string} network - Network name
     * @returns {Promise<Object>} Transaction result
     */
    async sendToken(fromPrivateKey, toAddress, tokenAddress, amount, network = 'ethereum') {
        try {
            return await this.executeWithProvider(network, async (provider) => {
                const wallet = new ethers.Wallet(fromPrivateKey, provider);
                
                // Validate addresses
                if (!ethers.isAddress(toAddress)) {
                    throw new Error(`Invalid recipient address: ${toAddress}`);
                }
                if (!ethers.isAddress(tokenAddress)) {
                    throw new Error(`Invalid token contract address: ${tokenAddress}`);
                }

                const abi = [
                    'function transfer(address to, uint256 amount) returns (bool)',
                    'function decimals() view returns (uint8)',
                    'function balanceOf(address owner) view returns (uint256)',
                    'function symbol() view returns (string)'
                ];

                const contract = new ethers.Contract(tokenAddress, abi, wallet);
                
                // Get token info
                let decimals, symbol, balance;
                try {
                    decimals = await contract.decimals();
                    symbol = await contract.symbol();
                    balance = await contract.balanceOf(wallet.address);
                } catch (tokenError) {
                    throw new Error(`Failed to read token contract. Is this a valid ERC-20 token? Error: ${tokenError.message}`);
                }

                const amountInWei = ethers.parseUnits(amount, decimals);
                
                // Check token balance
                if (balance < amountInWei) {
                    const balanceFormatted = ethers.formatUnits(balance, decimals);
                    throw new Error(`Insufficient token balance. Available: ${balanceFormatted} ${symbol}, Required: ${amount} ${symbol}`);
                }

                // Check native balance for gas
                const nativeBalance = await provider.getBalance(wallet.address);
                const minGas = network === 'ethereum' ? ethers.parseEther('0.001') : 
                              network === 'polygon' ? ethers.parseEther('0.01') : 
                              ethers.parseEther('0.0005');
                
                if (nativeBalance < minGas) {
                    const balanceFormatted = ethers.formatEther(nativeBalance);
                    throw new Error(`Insufficient native currency for gas fees. Available: ${balanceFormatted} ${this.networks[network]?.symbol || 'ETH'}, Required: ~${ethers.formatEther(minGas)} ${this.networks[network]?.symbol || 'ETH'}`);
                }

                // Get current nonce
                const nonce = await provider.getTransactionCount(wallet.address, 'pending');
                
                // Get fee data
                let feeData;
                try {
                    feeData = await provider.getFeeData();
                } catch (feeError) {
                    console.warn('Failed to get fee data, using defaults:', feeError.message);
                    feeData = { gasPrice: null, maxFeePerGas: null, maxPriorityFeePerGas: null };
                }

                // Estimate gas for token transfer
                let gasEstimate;
                try {
                    gasEstimate = await contract.transfer.estimateGas(toAddress, amountInWei);
                } catch (gasError) {
                    console.error('Gas estimation error:', gasError);
                    // Continue anyway
                }

                console.log(`[${network}] Sending ${amount} ${symbol} from ${wallet.address} to ${toAddress}`);
                console.log(`Token transfer params:`, {
                    tokenAddress,
                    nonce,
                    gasEstimate: gasEstimate?.toString()
                });

                // Build transaction with gas settings
                const txOptions = {};
                if (feeData.maxFeePerGas && feeData.maxPriorityFeePerGas) {
                    txOptions.maxFeePerGas = feeData.maxFeePerGas;
                    txOptions.maxPriorityFeePerGas = feeData.maxPriorityFeePerGas;
                } else if (feeData.gasPrice) {
                    txOptions.gasPrice = feeData.gasPrice;
                }
                if (gasEstimate) {
                    txOptions.gasLimit = gasEstimate;
                }

                // Send token transfer
                const tx = await contract.transfer(toAddress, amountInWei, txOptions);
                console.log(`✅ Token transfer broadcasted: ${tx.hash} on ${network}`);

                // Wait for confirmation
                const receipt = await Promise.race([
                    tx.wait(),
                    new Promise((_, reject) => 
                        setTimeout(() => reject(new Error('Transaction confirmation timeout after 60 seconds')), 60000)
                    )
                ]);

                if (!receipt || receipt.status === 0) {
                    throw new Error(`Token transfer failed on blockchain. Hash: ${tx.hash}`);
                }

                return {
                    success: true,
                    txHash: tx.hash,
                    from: wallet.address,
                    to: toAddress,
                    amount,
                    tokenAddress,
                    tokenSymbol: symbol,
                    network,
                    receipt,
                    gasUsed: receipt.gasUsed?.toString(),
                    blockNumber: receipt.blockNumber
                };
            });
        } catch (error) {
            console.error(`❌ Send token error [${network}]:`, {
                message: error.message,
                code: error.code,
                reason: error.reason,
                data: error.data
            });
            
            // Provide more helpful error messages
            let errorMessage = error.message || 'Unknown error occurred';
            
            if (error.message?.includes('insufficient funds') || error.message?.includes('Insufficient')) {
                errorMessage = error.message; // Already detailed
            } else if (error.message?.includes('nonce') || error.code === 'NONCE_EXPIRED') {
                errorMessage = 'Transaction nonce error. Please try again in a few seconds.';
            } else if (error.message?.includes('timeout')) {
                errorMessage = 'Transaction timeout. The network may be congested. Please try again.';
            } else if (error.message?.includes('402') || error.message?.includes('Payment Required')) {
                errorMessage = 'Tatum API requires a paid plan for sending transactions. Please configure fallback RPC providers (Alchemy/Infura) or upgrade your Tatum plan.';
            } else if (error.message?.includes('replacement transaction underpriced')) {
                errorMessage = 'A transaction with the same nonce is already pending. Please wait for it to confirm or increase gas price.';
            } else if (error.code === 'UNPREDICTABLE_GAS_LIMIT') {
                errorMessage = 'Cannot estimate gas. The transaction may fail. Please check the recipient address and token contract address.';
            } else if (error.code === 'ACTION_REJECTED' || error.reason === 'user rejected') {
                errorMessage = 'Transaction was rejected.';
            } else if (error.message?.includes('ERC-20') || error.message?.includes('token contract')) {
                errorMessage = `Token contract error: ${error.message}`;
            }
            
            return {
                success: false,
                error: errorMessage,
                errorCode: error.code,
                errorReason: error.reason
            };
        }
    }

    /**
     * Estimate gas for transaction
     * @param {Object} txParams - Transaction parameters
     * @param {string} network - Network name
     * @returns {Promise<Object>} Gas estimate
     */
    async estimateGas(txParams, network = 'ethereum') {
        try {
            return await this.executeWithProvider(network, async (provider) => {
                const gasEstimate = await provider.estimateGas(txParams);
                const feeData = await provider.getFeeData();

                return {
                    success: true,
                    gasLimit: gasEstimate.toString(),
                    gasPrice: feeData.gasPrice ? feeData.gasPrice.toString() : null,
                    maxFeePerGas: feeData.maxFeePerGas ? feeData.maxFeePerGas.toString() : null,
                    maxPriorityFeePerGas: feeData.maxPriorityFeePerGas ? feeData.maxPriorityFeePerGas.toString() : null
                };
            });
        } catch (error) {
            console.error('Estimate gas error:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    /**
     * Generate a new Ethereum wallet
     * @returns {Object} Wallet object with address and private key
     */
    generateWallet() {
        try {
            const wallet = ethers.Wallet.createRandom();
            
            return {
                success: true,
                address: wallet.address,
                privateKey: wallet.privateKey,
                mnemonic: wallet.mnemonic?.phrase || null
            };
        } catch (error) {
            console.error('Generate wallet error:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    /**
     * Get current block number
     * @param {string} network - Network name
     * @returns {Promise<number>} Block number
     */
    async getCurrentBlock(network = 'ethereum') {
        try {
            return await this.executeWithProvider(network, async (provider) => provider.getBlockNumber());
        } catch (error) {
            console.error('Get block number error:', error);
            return null;
        }
    }

    /**
     * Get network gas prices
     * @param {string} network - Network name
     * @returns {Promise<Object>} Gas prices
     */
    async getGasPrices(network = 'ethereum') {
        try {
            return await this.executeWithProvider(network, async (provider) => {
                const feeData = await provider.getFeeData();

                return {
                    success: true,
                    network,
                    gasPrice: feeData.gasPrice ? ethers.formatUnits(feeData.gasPrice, 'gwei') : null,
                    maxFeePerGas: feeData.maxFeePerGas ? ethers.formatUnits(feeData.maxFeePerGas, 'gwei') : null,
                    maxPriorityFeePerGas: feeData.maxPriorityFeePerGas ? ethers.formatUnits(feeData.maxPriorityFeePerGas, 'gwei') : null
                };
            });
        } catch (error) {
            console.error('Get gas prices error:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    /**
     * Get transaction history for a wallet address
     * @param {string} address - Wallet address
     * @param {string} network - Network name
     * @param {number} limit - Number of transactions to fetch
     * @returns {Promise<Object>} Transaction history
     */
    async getAddressTransactions(address, network = 'ethereum', limit = 50) {
        try {
            // Try Tatum API first
            if (this.tatumApiKey) {
                const chainMap = {
                    ethereum: 'ethereum',
                    polygon: 'polygon',
                    bsc: 'bsc',
                    sepolia: 'ethereum-sepolia'
                };
                const chain = chainMap[network] || 'ethereum';
                
                try {
                    const result = await this.tatumRequest(
                        `/blockchain/transaction/${chain}/address/${address}?pageSize=${limit}`,
                        'GET'
                    );
                    if (result.success && result.data) {
                        return {
                            success: true,
                            transactions: Array.isArray(result.data) ? result.data : result.data.transactions || [],
                            provider: 'tatum'
                        };
                    }
                } catch (tatumError) {
                    // Tatum API might not support this endpoint, fallback to RPC
                    console.warn('Tatum address transaction endpoint not available, using RPC fallback');
                }
            }

            // Fallback: Use RPC provider to get recent transactions
            // Note: Most RPC providers don't have direct address transaction history
            // This is a simplified approach - in production, use a blockchain indexer
            const provider = this.getProvider(network);
            if (!provider) {
                return {
                    success: false,
                    error: 'No provider available'
                };
            }

            // For now, return empty array - full transaction history requires a blockchain indexer
            // In production, integrate with services like Alchemy, Moralis, or The Graph
            return {
                success: true,
                transactions: [],
                provider: 'rpc',
                note: 'Full transaction history requires blockchain indexer integration'
            };
        } catch (error) {
            console.error('Get address transactions error:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    /**
     * Check for incoming transactions to an address
     * This method checks recent transactions and identifies deposits
     * @param {string} address - Wallet address to check
     * @param {string} network - Network name
     * @param {string} lastCheckedBlock - Last block number checked (optional)
     * @returns {Promise<Object>} Incoming transactions
     */
    async checkIncomingTransactions(address, network = 'ethereum', lastCheckedBlock = null) {
        try {
            let provider = this.getProvider(network);
            if (!provider) {
                // Try backup provider
                provider = this.getProvider(network, true);
                if (!provider) {
                    return {
                        success: false,
                        error: 'No RPC provider available for this network'
                    };
                }
            }

            let currentBlock;
            try {
                currentBlock = await provider.getBlockNumber();
            } catch (blockError) {
                console.error(`Failed to get block number for ${network}:`, blockError.message);
                return {
                    success: false,
                    error: `Failed to connect to ${network} network: ${blockError.message}`
                };
            }
            // Check only last 50 blocks to avoid timeout (can be adjusted based on network speed)
            // For faster networks like Polygon, can check more blocks
            const blocksToCheck = network === 'polygon' ? 100 : 
                                 network === 'bsc' ? 50 : 30;
            const startBlock = lastCheckedBlock ? parseInt(lastCheckedBlock) : Math.max(0, currentBlock - blocksToCheck);
            
            const incomingTxs = [];
            let checkedBlocks = 0;
            const maxBlocksToCheck = Math.min(blocksToCheck, currentBlock - startBlock);
            
            // Add timeout protection - max 30 seconds
            const startTime = Date.now();
            const maxTime = 30000; // 30 seconds

            // Get recent blocks and check for transactions to this address
            // Process in batches to avoid timeout
            for (let blockNum = startBlock; blockNum <= currentBlock && checkedBlocks < maxBlocksToCheck; blockNum++) {
                // Check timeout
                if (Date.now() - startTime > maxTime) {
                    console.warn(`Check deposits timeout after ${checkedBlocks} blocks`);
                    break;
                }
                
                try {
                    const block = await provider.getBlock(blockNum, true);
                    checkedBlocks++;
                    
                    if (block && block.transactions && Array.isArray(block.transactions)) {
                        for (const tx of block.transactions) {
                            // Check if transaction is to our address
                            if (tx && tx.to && tx.to.toLowerCase() === address.toLowerCase() && 
                                tx.from && tx.from.toLowerCase() !== address.toLowerCase()) {
                                try {
                                    const receipt = await provider.getTransactionReceipt(tx.hash);
                                    if (receipt && receipt.status === 1) {
                                        incomingTxs.push({
                                            hash: tx.hash,
                                            from: tx.from,
                                            to: tx.to,
                                            value: ethers.formatEther(tx.value || '0'),
                                            blockNumber: blockNum,
                                            timestamp: block.timestamp || Date.now(),
                                            status: 'success'
                                        });
                                    }
                                } catch (receiptError) {
                                    // Skip if receipt can't be fetched
                                    continue;
                                }
                            }
                        }
                    }
                } catch (blockError) {
                    // Skip blocks that can't be fetched
                    continue;
                }
            }

            return {
                success: true,
                transactions: incomingTxs,
                lastCheckedBlock: currentBlock,
                totalFound: incomingTxs.length,
                blocksChecked: checkedBlocks
            };
        } catch (error) {
            console.error('Check incoming transactions error:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }
}

module.exports = new BlockchainService();
