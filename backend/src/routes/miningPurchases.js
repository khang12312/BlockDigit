/**
 * Mining Purchase Routes
 * User-facing endpoints for purchasing mining plans
 */

const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const { auth } = require('../middleware/auth');
const db = require('../models/sequelize');
const { Op } = require('sequelize');

const { User, MiningPackage, MiningPurchaseRequest, Transaction, UserMining, SystemSetting, WalletAddress } = db;
// UserWallet is not in sequelize models, get it from main models
const mainDb = require('../models');
const UserWallet = mainDb.UserWallet;

/**
 * @route   GET /api/v1/mining/admin-address
 * @desc    Get admin wallet address for a specific network and token type
 * @access  Private (User)
 */
router.get('/admin-address', auth, async (req, res) => {
  console.log('🔍 /admin-address route hit in miningPurchases - query:', req.query);
  try {
    const { network, token_type = 'usdt' } = req.query;

    if (!network) {
      return res.status(400).json({
        success: false,
        error: 'Network parameter is required (ethereum, polygon, bsc)'
      });
    }

    const normalizedNetwork = network.toLowerCase();
    if (!['ethereum', 'polygon', 'bsc'].includes(normalizedNetwork)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid network. Supported: ethereum, polygon, bsc'
      });
    }

    // Get admin wallet addresses from settings
    console.log('🔍 Fetching admin wallet addresses from settings...');
    let adminWalletSettings;
    try {
      adminWalletSettings = await SystemSetting.getSetting('admin_wallet_addresses');
      console.log('📦 Raw admin wallet settings:', adminWalletSettings);
      console.log('📦 Type:', typeof adminWalletSettings);
    } catch (dbError) {
      console.error('❌ Database error fetching settings:', dbError);
      return res.status(500).json({
        success: false,
        error: 'Failed to fetch admin wallet settings from database',
        details: dbError.message
      });
    }
    
    if (!adminWalletSettings) {
      console.warn('⚠️  Admin wallet addresses setting not found in database');
      return res.status(200).json({
        success: false,
        error: 'Admin wallet addresses not configured. Please configure them in admin settings.'
      });
    }

    let adminWallets = {};
    if (typeof adminWalletSettings === 'string') {
      try {
        adminWallets = JSON.parse(adminWalletSettings);
        console.log('✅ Parsed admin wallets from string:', adminWallets);
      } catch (e) {
        console.error('❌ Error parsing admin wallet settings:', e);
        return res.status(500).json({
          success: false,
          error: 'Invalid admin wallet configuration (JSON parse error)',
          details: e.message
        });
      }
    } else if (typeof adminWalletSettings === 'object') {
      adminWallets = adminWalletSettings;
      console.log('✅ Admin wallets is already an object:', adminWallets);
    } else {
      console.error('❌ Unexpected admin wallet settings type:', typeof adminWalletSettings);
      return res.status(500).json({
        success: false,
        error: 'Invalid admin wallet configuration format'
      });
    }

    // Normalize keys
    if (adminWallets.Ethereum && !adminWallets.ethereum) adminWallets.ethereum = adminWallets.Ethereum;
    if (adminWallets.Polygon && !adminWallets.polygon) adminWallets.polygon = adminWallets.Polygon;
    if (adminWallets.BSC && !adminWallets.bsc) adminWallets.bsc = adminWallets.BSC;

    const adminAddress = adminWallets[normalizedNetwork];

    if (!adminAddress) {
      return res.status(200).json({
        success: false,
        error: `Admin wallet address not configured for ${normalizedNetwork} network. Please configure it in admin settings. Available networks: ${Object.keys(adminWallets).length > 0 ? Object.keys(adminWallets).join(', ') : 'none'}`
      });
    }

    res.json({
      success: true,
      data: {
        network: normalizedNetwork,
        token_type: token_type,
        admin_wallet_address: adminAddress
      }
    });

  } catch (error) {
    console.error('Get admin address error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch admin wallet address',
      details: error.message
    });
  }
});

/**
 * @route   GET /api/v1/mining/packages
 * @desc    Get all available mining packages
 * @access  Public
 */
router.get('/packages', async (req, res) => {
  console.log('📦 GET /packages request received');
  try {
    console.log('🔍 Querying MiningPackage.findAll...');
    const packages = await MiningPackage.findAll({ 
      where: { is_active: 1 }
    });
    
    console.log(`✅ Found ${packages.length} packages from database`);
    
    // Sort in JavaScript instead
    const sortedPackages = packages.map(p => p.toJSON()).sort((a, b) => a.price - b.price);
    
    console.log('📤 Sending response with packages');
    return res.status(200).json({
      success: true,
      data: sortedPackages
    });
  } catch (error) {
    console.error('❌ Get packages error:', error.message);
    console.error('Full error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch mining packages',
      error: error.message
    });
  }
});

/**
 * @route   POST /api/v1/mining/purchase
 * @desc    Purchase a mining plan (creates request for admin activation)
 * @access  Private (User)
 */
router.post('/purchase', [
  auth,
  body('package_id').isInt().withMessage('Valid package ID is required'),
  body('payment_method').optional().isString(),
  body('blockchain_network').optional().isIn(['ethereum', 'polygon', 'bsc']),
  body('token_type').optional().isIn(['usdt', 'native']),
  body('user_wallet_address').optional().isString()
], async (req, res) => {
  try {
    // ============================================================
    // VERSION MARKER: If you see "[VERSION: FIX-BLOCKCHAIN-2024]" 
    // in the logs, the new code is running
    // ============================================================
    console.log('═══════════════════════════════════════════════════════');
    console.log('📥 PURCHASE REQUEST RECEIVED [VERSION: FIX-BLOCKCHAIN-2024]');
    console.log('═══════════════════════════════════════════════════════');
    console.log('Request body:', JSON.stringify(req.body, null, 2));
    console.log('Payment method (raw):', req.body.payment_method);
    console.log('Payment method type:', typeof req.body.payment_method);
    console.log('═══════════════════════════════════════════════════════');
    
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      console.error('Validation errors:', errors.array());
      console.error('Request body:', req.body);
      return res.status(400).json({ 
        success: false,
        message: 'Validation failed',
        errors: errors.array() 
      });
    }

    const { 
      package_id, 
      payment_method = 'blockchain', 
      blockchain_network,
      token_type = 'usdt',
      user_wallet_address
    } = req.body;
    
    // Normalize payment_method to lowercase - be very explicit
    const normalizedPaymentMethod = String(payment_method || 'blockchain').toLowerCase().trim();
    
    console.log('═══════════════════════════════════════════════════════');
    console.log('🔧 PAYMENT METHOD NORMALIZATION');
    console.log('═══════════════════════════════════════════════════════');
    console.log('Original payment_method:', payment_method);
    console.log('Original type:', typeof payment_method);
    console.log('Normalized:', normalizedPaymentMethod);
    console.log('Normalized type:', typeof normalizedPaymentMethod);
    console.log('Is "blockchain"?', normalizedPaymentMethod === 'blockchain');
    console.log('Is "balance"?', normalizedPaymentMethod === 'balance');
    console.log('String comparison test:', '"blockchain" === "blockchain" =', 'blockchain' === 'blockchain');
    console.log('Normalized comparison test:', `"${normalizedPaymentMethod}" === "blockchain" =`, normalizedPaymentMethod === 'blockchain');
    console.log('═══════════════════════════════════════════════════════');
    
    const userId = req.user.id;

    // Use req.user directly - it's already fetched by auth middleware with balance
    // Only query database if balance is explicitly missing
    const user = req.user;
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    // Ensure balance is available (should be from auth middleware, but set to 0 if missing)
    if (user.balance === undefined || user.balance === null) {
      console.log('⚠️ req.user.balance not available, defaulting to 0');
      user.balance = 0;
    }

    // Get mining package
    const miningPackage = await MiningPackage.findByPk(package_id);
    if (!miningPackage) {
      return res.status(404).json({ error: 'Mining package not found' });
    }

    if (!miningPackage.is_active) {
      return res.status(400).json({ error: 'This package is not available' });
    }

    // Validate user balance only for balance payment method
    // For blockchain payments, balance check is not needed (user pays from blockchain wallet)
    const packagePrice = parseFloat(miningPackage.price);
    
    // CRITICAL: Normalize and check payment method FIRST
    // Use strict string comparison to ensure it works
    const isBlockchainPayment = String(normalizedPaymentMethod) === String('blockchain');
    const isBalancePayment = String(normalizedPaymentMethod) === String('balance');
    
    // Debug: Log the exact comparison
    console.log('🔍 STRICT COMPARISON CHECK:');
    console.log('  normalizedPaymentMethod value:', JSON.stringify(normalizedPaymentMethod));
    console.log('  normalizedPaymentMethod length:', normalizedPaymentMethod.length);
    console.log('  "blockchain" value:', JSON.stringify('blockchain'));
    console.log('  "blockchain" length:', 'blockchain'.length);
    console.log('  Comparison result:', isBlockchainPayment);
    console.log('  Type check - normalizedPaymentMethod type:', typeof normalizedPaymentMethod);
    console.log('  Type check - "blockchain" type:', typeof 'blockchain');
    
    console.log('═══════════════════════════════════════════════════════');
    console.log('💳 PAYMENT METHOD VALIDATION');
    console.log('═══════════════════════════════════════════════════════');
    console.log('Raw payment_method:', payment_method);
    console.log('Normalized:', normalizedPaymentMethod);
    console.log('isBlockchainPayment:', isBlockchainPayment);
    console.log('isBalancePayment:', isBalancePayment);
    console.log('User balance:', user.balance);
    console.log('Package price:', packagePrice);
    console.log('═══════════════════════════════════════════════════════');
    
    // ============================================================
    // CRITICAL: PAYMENT METHOD CHECK - MUST BE FIRST
    // ============================================================
    // For blockchain payments, we SKIP balance check entirely
    // For balance payments, we check user's internal balance
    // ============================================================rs
    
    
    console.log('═══════════════════════════════════════════════════════');
    console.log('🚨 PAYMENT METHOD DECISION POINT');
    console.log('═══════════════════════════════════════════════════════');
    console.log('normalizedPaymentMethod:', JSON.stringify(normalizedPaymentMethod));
    console.log('isBlockchainPayment:', isBlockchainPayment);
    console.log('isBalancePayment:', isBalancePayment);
    console.log('═══════════════════════════════════════════════════════');
    
    // ============================================================
    // CRITICAL: Check payment method and SKIP balance for blockchain
    // ============================================================
    // Use DIRECT string comparison - no variables, just the raw check
    const isBlockchain = normalizedPaymentMethod === 'blockchain';
    const isBalance = normalizedPaymentMethod === 'balance';
    
    console.log('🔍 FINAL PAYMENT METHOD CHECK:');
    console.log('  normalizedPaymentMethod:', JSON.stringify(normalizedPaymentMethod));
    console.log('  isBlockchain (direct):', isBlockchain);
    console.log('  isBalance (direct):', isBalance);
    console.log('  isBlockchainPayment:', isBlockchainPayment);
    console.log('  isBalancePayment:', isBalancePayment);
    
    // ONLY check balance if payment method is EXPLICITLY 'balance'
    // For ANYTHING else (including 'blockchain'), skip balance check
    if (isBalance === true) {
      console.log('💰 BALANCE PAYMENT DETECTED - Checking user balance...');
      const userBalance = parseFloat(user.balance || 0);
      console.log('💰 Balance check:', { available: userBalance, required: packagePrice });
      
      if (userBalance < packagePrice) {
        console.log('❌ Insufficient balance:', { available: userBalance, required: packagePrice });
        return res.status(400).json({ 
          success: false,
          message: 'Insufficient balance',
          available: userBalance,
          required: packagePrice
        });
      }
      console.log('✅ Balance sufficient:', { available: userBalance, required: packagePrice });
    } else {
      // For blockchain or any other payment method, skip balance check
      console.log('✅✅✅ SKIPPING BALANCE CHECK (payment method is not "balance") ✅✅✅');
      console.log('✅ Payment method:', normalizedPaymentMethod);
      console.log('✅ Proceeding to next validation (pending purchase check)...');
    }

    // Check if user already has pending purchase for same package
    // Only select columns that exist in the database table
    const existingPending = await MiningPurchaseRequest.findOne({
      where: {
        user_id: userId,
        package_id: package_id,
        status: 'pending'
      },
      attributes: [
        'id', 'user_id', 'package_id', 'amount', 'currency', 'status',
        'payment_method', 'admin_id', 'admin_notes', 'rejection_reason',
        'user_mining_id', 'activated_at', 'reviewed_at', 'refunded_at',
        'metadata', 'created_at', 'updated_at'
      ]
    });

    if (existingPending) {
      // Parse metadata to get blockchain details if available
      const metadata = existingPending.metadata || {};
      return res.status(400).json({ 
        success: false,
        error: 'You already have a pending purchase request for this package',
        existing_request: {
          id: existingPending.id,
          package_id: existingPending.package_id,
          amount: existingPending.amount,
          payment_method: existingPending.payment_method,
          status: existingPending.status,
          created_at: existingPending.created_at,
          blockchain_network: metadata.blockchain_network || null,
          token_type: metadata.token_type || null,
          user_wallet_address: metadata.user_wallet_address || null
        },
        message: 'Please wait for admin approval or cancel the existing request before creating a new one.'
      });
    }

    // Check if user already has active plan (if single plan limit)
    if (miningPackage.single_plan_limit) {
      const activePlan = await UserMining.findOne({
        where: {
          user_id: userId,
          status: 'active'
        }
      });

      if (activePlan) {
        return res.status(400).json({ 
          error: 'You already have an active mining plan. Complete it before purchasing a new one.' 
        });
      }
    }

    // Check KYC requirement
    if (miningPackage.requires_kyc && user.kyc_status !== 'approved') {
      return res.status(400).json({ 
        error: 'KYC verification required to purchase this package',
        kyc_status: user.kyc_status
      });
    }

    // Handle blockchain payment method
    let adminWalletAddress = null;
    let userWalletAddressFinal = user_wallet_address || null;

    if (normalizedPaymentMethod === 'blockchain') {
      // Validate blockchain payment parameters
      if (!blockchain_network) {
        return res.status(400).json({
          error: 'Blockchain network is required for blockchain payment method (ethereum, polygon, bsc)'
        });
      }

      const normalizedNetwork = blockchain_network.toLowerCase();
      if (!['ethereum', 'polygon', 'bsc'].includes(normalizedNetwork)) {
        return res.status(400).json({
          error: 'Invalid network. Supported: ethereum, polygon, bsc'
        });
      }

      if (!['usdt', 'native'].includes(token_type.toLowerCase())) {
        return res.status(400).json({
          error: 'Invalid token type. Supported: usdt, native'
        });
      }

      // Get admin wallet address for this network
      const adminWalletSettings = await SystemSetting.getSetting('admin_wallet_addresses');
      
      if (!adminWalletSettings) {
        return res.status(400).json({
          error: 'Admin wallet addresses not configured. Please contact support.'
        });
      }

      let adminWallets = {};
      if (typeof adminWalletSettings === 'string') {
        try {
          adminWallets = JSON.parse(adminWalletSettings);
        } catch (e) {
          return res.status(500).json({
            error: 'Invalid admin wallet configuration'
          });
        }
      } else {
        adminWallets = adminWalletSettings;
      }

      // Normalize keys
      if (adminWallets.Ethereum && !adminWallets.ethereum) adminWallets.ethereum = adminWallets.Ethereum;
      if (adminWallets.Polygon && !adminWallets.polygon) adminWallets.polygon = adminWallets.Polygon;
      if (adminWallets.BSC && !adminWallets.bsc) adminWallets.bsc = adminWallets.BSC;

      adminWalletAddress = adminWallets[normalizedNetwork];

      if (!adminWalletAddress) {
        return res.status(400).json({
          error: `Admin wallet address not configured for ${normalizedNetwork} network. Please contact support.`
        });
      }

      // Get or validate user's wallet address
      if (!user_wallet_address) {
        // Get user's primary wallet for this network
        const userWallet = await UserWallet.findOne({
          where: {
            user_id: userId,
            network: normalizedNetwork,
            is_primary: true
          }
        });

        if (!userWallet || !userWallet.address) {
          return res.status(400).json({
            error: `You don't have a wallet configured for ${normalizedNetwork} network. Please create a wallet first.`
          });
        }

        userWalletAddressFinal = userWallet.address;
      } else {
        // Validate that user owns this wallet address
        // Check both UserWallet and WalletAddress tables
        let userWallet = null;
        
        // Try UserWallet first if it exists
        if (UserWallet) {
          try {
            userWallet = await UserWallet.findOne({
              where: {
                user_id: userId,
                address: user_wallet_address.toLowerCase(),
                network: normalizedNetwork
              }
            });
          } catch (e) {
            console.log('UserWallet query failed, trying WalletAddress:', e.message);
          }
        }

        // If not in UserWallet, check WalletAddress table
        if (!userWallet) {
          const walletAddress = await WalletAddress.findOne({
            where: {
              user_id: userId,
              address: user_wallet_address.toLowerCase(),
              network: normalizedNetwork
            }
          });

          if (!walletAddress) {
            return res.status(400).json({
              error: `Wallet address ${user_wallet_address} not found in your account for ${normalizedNetwork} network. Please create a wallet first.`
            });
          }

          // Use the address from WalletAddress
          userWalletAddressFinal = walletAddress.address;
        } else {
          userWalletAddressFinal = userWallet.address;
        }
      }
    }

    // For blockchain payments, execute transaction IMMEDIATELY
    let blockchainTxHash = null;
    let blockchainTxError = null;
    
    if (normalizedPaymentMethod === 'blockchain' && blockchain_network && token_type && adminWalletAddress && userWalletAddressFinal) {
      try {
        console.log('═══════════════════════════════════════════════════════');
        console.log('🚀 EXECUTING BLOCKCHAIN PAYMENT IMMEDIATELY');
        console.log('═══════════════════════════════════════════════════════');
        console.log('Network:', blockchain_network);
        console.log('Token Type:', token_type);
        console.log('Amount:', packagePrice);
        console.log('From:', userWalletAddressFinal);
        console.log('To:', adminWalletAddress);
        console.log('═══════════════════════════════════════════════════════');

        // Get user's wallet with private key
        const normalizedNetwork = blockchain_network.toLowerCase();
        let userWallet = null;
        
        // Try UserWallet first
        if (UserWallet) {
          try {
            userWallet = await UserWallet.findOne({
              where: {
                user_id: userId,
                address: userWalletAddressFinal.toLowerCase(),
                network: normalizedNetwork
              }
            });
          } catch (e) {
            console.log('UserWallet query failed:', e.message);
          }
        }

        if (!userWallet || !userWallet.encrypted_private_key) {
          throw new Error('User wallet not found or missing private key. Please ensure your wallet is properly configured.');
        }

        // Decrypt private key
        const CryptoUtils = require('../utils/cryptoUtils');
        const userPrivateKey = CryptoUtils.decrypt(userWallet.encrypted_private_key);

        // Initialize blockchain service
        if (!blockchainService) {
          blockchainService = require('../services/blockchain');
        }

        if (!blockchainService) {
          throw new Error('Blockchain service is not available');
        }

        // Check native balance for gas fees first
        const nativeBalance = await blockchainService.getBalance(userWalletAddressFinal, normalizedNetwork);
        const nativeBalanceAmount = parseFloat(nativeBalance?.balance || 0);
        const minGasRequired = normalizedNetwork === 'bsc' ? 0.0005 : normalizedNetwork === 'polygon' ? 0.01 : 0.001; // BNB, MATIC, ETH
        
        if (nativeBalanceAmount < minGasRequired) {
          throw new Error(`Insufficient native currency for gas fees. You need at least ${minGasRequired} ${nativeBalance?.symbol || 'native'} for transaction fees. Current balance: ${nativeBalanceAmount}`);
        }

        // Check token balance (USDT)
        if (token_type.toLowerCase() === 'usdt') {
          const USDT_ADDRESSES = {
            ethereum: '0xdAC17F958D2ee523a2206206994597C13D831ec7',
            polygon: '0xc2132D05D31c914a87C6611C10748AEb04B58e8F',
            bsc: '0x55d398326f99059fF775485246999027B3197955'
          };
          
          const usdtAddress = USDT_ADDRESSES[normalizedNetwork];
          if (!usdtAddress) {
            throw new Error(`USDT not supported on ${normalizedNetwork} network`);
          }

          // Check USDT balance
          const usdtBalance = await blockchainService.getTokenBalance(
            userWalletAddressFinal,
            usdtAddress,
            normalizedNetwork
          );

          const availableUSDT = parseFloat(usdtBalance?.balance || 0);
          
          if (!usdtBalance?.success || availableUSDT < packagePrice) {
            throw new Error(`Insufficient USDT balance. Available: ${availableUSDT}, Required: ${packagePrice}`);
          }

          // Send USDT transaction
          console.log('💰 Sending USDT transaction...');
          const transferResult = await blockchainService.sendToken(
            userPrivateKey,
            adminWalletAddress,
            usdtAddress,
            packagePrice.toString(),
            normalizedNetwork
          );

          if (transferResult.success) {
            blockchainTxHash = transferResult.txHash;
            console.log(`✅ USDT transaction successful! Hash: ${blockchainTxHash}`);
          } else {
            blockchainTxError = transferResult.error || 'Transaction failed';
            throw new Error(blockchainTxError);
          }
        } else if (token_type.toLowerCase() === 'native') {
          // Send native currency transaction
          console.log('💰 Sending native currency transaction...');
          const transferResult = await blockchainService.sendNativeCurrency(
            userPrivateKey,
            adminWalletAddress,
            packagePrice.toString(),
            normalizedNetwork
          );

          if (transferResult.success) {
            blockchainTxHash = transferResult.txHash;
            console.log(`✅ Native currency transaction successful! Hash: ${blockchainTxHash}`);
          } else {
            blockchainTxError = transferResult.error || 'Transaction failed';
            throw new Error(blockchainTxError);
          }
        }

        console.log('═══════════════════════════════════════════════════════');
        console.log('✅ BLOCKCHAIN PAYMENT COMPLETED SUCCESSFULLY');
        console.log('═══════════════════════════════════════════════════════');
      } catch (blockchainError) {
        console.error('❌ Blockchain payment error:', blockchainError.message);
        blockchainTxError = blockchainError.message;
        // Don't fail the purchase request creation - let admin handle it
        // But mark it in metadata so admin knows transaction failed
      }
    }

    // Create purchase request
    // Store blockchain-related fields in metadata since those columns don't exist in DB
    // Use fields option to only set columns that exist in the database
    const purchaseRequest = await MiningPurchaseRequest.create({
      user_id: userId,
      package_id: package_id,
      amount: packagePrice,
      currency: 'USD',
      status: 'pending',
      payment_method: normalizedPaymentMethod,
      metadata: {
        package_name: miningPackage.name,
        package_type: miningPackage.type,
        duration_days: miningPackage.duration_days,
        hash_rate: miningPackage.hash_rate,
        // Store blockchain payment details in metadata
        blockchain_network: normalizedPaymentMethod === 'blockchain' ? blockchain_network?.toLowerCase() : null,
        token_type: normalizedPaymentMethod === 'blockchain' ? token_type?.toLowerCase() : null,
        admin_wallet_address: adminWalletAddress,
        user_wallet_address: userWalletAddressFinal,
        // Store transaction hash if payment was executed immediately
        blockchain_tx_hash: blockchainTxHash || null,
        blockchain_tx_error: blockchainTxError || null,
        payment_executed: !!blockchainTxHash
      }
    }, {
      fields: [
        'user_id', 'package_id', 'amount', 'currency', 'status', 
        'payment_method', 'metadata', 'created_at', 'updated_at'
      ]
    });

    // Create transaction record
    // Use 'purchase' type (matches database CHECK constraint - 'mining_purchase' is not allowed)
    const transactionStatus = blockchainTxHash ? 'completed' : 'pending';
    await Transaction.create({
      user_id: userId,
      type: blockchainTxHash ? 'package_payment_blockchain' : 'purchase',
      amount: packagePrice,
      currency: normalizedPaymentMethod === 'blockchain' ? (token_type?.toUpperCase() || 'USDT') : 'USD',
      status: transactionStatus,
      description: `Mining plan purchase: ${miningPackage.name}${blockchainTxHash ? ` (Blockchain TX: ${blockchainTxHash})` : ''}`,
      reference_id: purchaseRequest.id,
      reference_type: 'mining_purchase_request',
      tx_hash: blockchainTxHash || null,
      network: normalizedPaymentMethod === 'blockchain' ? blockchain_network?.toLowerCase() : null,
      metadata: blockchainTxHash ? JSON.stringify({
        network: blockchain_network?.toLowerCase(),
        token_type: token_type?.toLowerCase(),
        from_address: userWalletAddressFinal,
        to_address: adminWalletAddress,
        tx_hash: blockchainTxHash
      }) : null
    });

    // Send notification to user about submission
    let notificationService;
    try {
      notificationService = require('../services/notificationService');
      if (notificationService) {
        const template = notificationService.templates.packagePurchaseSubmitted(
          miningPackage.name || 'Package',
          packagePrice
        );
        await notificationService.createNotification(
          userId,
          template.title,
          template.message,
          template.type,
          {
            request_id: purchaseRequest.id,
            package_id: miningPackage.id,
            package_name: miningPackage.name,
            amount: packagePrice,
            payment_method: payment_method,
            blockchain_network: blockchain_network,
            token_type: token_type
          }
        );
      }
    } catch (notifError) {
      console.error('Failed to send purchase notification:', notifError);
      // Don't fail the purchase if notification fails
    }

    // Build response message based on payment method
    let responseMessage = 'Mining plan purchase request submitted successfully. Awaiting admin activation.';
    let paymentInstructions = null;
    
    if (normalizedPaymentMethod === 'blockchain') {
      if (blockchainTxHash) {
        responseMessage = `Blockchain payment executed successfully! Transaction hash: ${blockchainTxHash}. Your purchase request is now pending admin approval.`;
        paymentInstructions = {
          network: blockchain_network?.toLowerCase(),
          token_type: token_type?.toLowerCase(),
          admin_wallet_address: adminWalletAddress,
          user_wallet_address: userWalletAddressFinal,
          amount: packagePrice,
          tx_hash: blockchainTxHash,
          explorer_url: blockchain_network?.toLowerCase() === 'bsc' 
            ? `https://bscscan.com/tx/${blockchainTxHash}`
            : blockchain_network?.toLowerCase() === 'polygon'
            ? `https://polygonscan.com/tx/${blockchainTxHash}`
            : `https://etherscan.io/tx/${blockchainTxHash}`,
          note: 'Payment has been sent to admin wallet. Awaiting admin approval to activate your mining plan.'
        };
      } else {
        responseMessage = `Blockchain payment failed: ${blockchainTxError || 'Unknown error'}. Purchase request created but payment needs to be completed manually.`;
        paymentInstructions = {
          network: blockchain_network?.toLowerCase(),
          token_type: token_type?.toLowerCase(),
          admin_wallet_address: adminWalletAddress,
          user_wallet_address: userWalletAddressFinal,
          amount: packagePrice,
          error: blockchainTxError,
          note: 'Please send the payment manually to the admin wallet address above, or contact support.'
        };
      }
    }

    res.status(201).json({
      success: true,
      message: responseMessage,
      data: {
        request_id: purchaseRequest.id,
        package: {
          id: miningPackage.id,
          name: miningPackage.name,
          type: miningPackage.type,
          price: miningPackage.price
        },
        amount_paid: packagePrice,
        status: purchaseRequest.status,
        created_at: purchaseRequest.created_at,
        estimated_activation: '24-48 hours',
        payment_method: normalizedPaymentMethod,
        payment_instructions: paymentInstructions
      }
    });

  } catch (error) {
    console.error('═══════════════════════════════════════════════════════');
    console.error('❌ MINING PURCHASE ERROR');
    console.error('═══════════════════════════════════════════════════════');
    console.error('Error name:', error.name);
    console.error('Error message:', error.message);
    console.error('Error stack:', error.stack);
    if (error.original) {
      console.error('Original error:', error.original);
    }
    if (error.sql) {
      console.error('SQL query:', error.sql);
    }
    console.error('═══════════════════════════════════════════════════════');
    
    // Handle database connection errors
    if (error.name === 'SequelizeDatabaseError' || error.name === 'SequelizeConnectionError') {
      return res.status(503).json({ 
        success: false,
        error: 'Database connection error',
        message: 'Unable to connect to database. Please try again in a moment.',
        details: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
    
    res.status(500).json({ 
      success: false,
      error: 'Failed to process mining purchase',
      message: error.message || 'An unexpected error occurred',
      details: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
});

/**
 * @route   GET /api/v1/mining/my-purchases
 * @desc    Get user's mining purchase requests
 * @access  Private (User)
 */
router.get('/my-purchases', auth, async (req, res) => {
  try {
    const userId = req.user.id;
    const { status, limit = 20, offset = 0 } = req.query;

    const whereClause = { user_id: userId };
    if (status) {
      whereClause.status = status;
    }

    const purchases = await MiningPurchaseRequest.findAndCountAll({
      where: whereClause,
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [['created_at', 'DESC']],
      include: [
        {
          model: MiningPackage,
          as: 'package',
          attributes: ['id', 'name', 'type', 'price', 'hash_rate', 'duration_days']
        },
        {
          model: User,
          as: 'admin',
          attributes: ['id', 'username', 'email'],
          required: false
        }
      ]
    });

    res.json({
      success: true,
      data: purchases.rows,
      pagination: {
        total: purchases.count,
        limit: parseInt(limit),
        offset: parseInt(offset),
        pages: Math.ceil(purchases.count / parseInt(limit))
      }
    });

  } catch (error) {
    console.error('Get mining purchases error:', error);
    res.status(500).json({ 
      error: 'Failed to fetch mining purchases',
      details: error.message 
    });
  }
});

/**
 * @route   GET /api/v1/mining/my-purchases/:id
 * @desc    Get specific purchase request details
 * @access  Private (User - own requests only)
 */
/**
 * @route   DELETE /api/v1/mining/purchase/:id
 * @desc    Cancel a pending purchase request
 * @access  Private (User)
 */
router.delete('/purchase/:id', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const purchaseRequest = await MiningPurchaseRequest.findOne({
      where: {
        id: id,
        user_id: userId,
        status: 'pending'
      },
      attributes: [
        'id', 'user_id', 'package_id', 'amount', 'currency', 'status',
        'payment_method', 'admin_id', 'admin_notes', 'rejection_reason',
        'user_mining_id', 'activated_at', 'reviewed_at', 'refunded_at',
        'metadata', 'created_at', 'updated_at'
      ]
    });

    if (!purchaseRequest) {
      return res.status(404).json({
        success: false,
        error: 'Purchase request not found or cannot be cancelled',
        message: 'The request may have already been processed or does not belong to you.'
      });
    }

    // Update status to 'cancelled' (or 'rejected' if you prefer)
    await purchaseRequest.update({
      status: 'rejected',
      rejection_reason: 'Cancelled by user',
      reviewed_at: new Date()
    });

    // Create audit log
    try {
      await AuditLog.create({
        user_id: userId,
        action: 'cancel_purchase_request',
        entity_type: 'mining_purchase_request',
        entity_id: purchaseRequest.id,
        details: `User cancelled pending purchase request for package ${purchaseRequest.package_id}`,
        ip_address: req.ip || req.connection.remoteAddress,
        user_agent: req.get('user-agent')
      });
    } catch (auditError) {
      console.error('Failed to create audit log:', auditError);
      // Don't fail the cancellation if audit log fails
    }

    res.json({
      success: true,
      message: 'Purchase request cancelled successfully',
      data: {
        request_id: purchaseRequest.id,
        status: 'rejected'
      }
    });

  } catch (error) {
    console.error('Cancel purchase request error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to cancel purchase request',
      details: error.message
    });
  }
});

router.get('/my-purchases/:id', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const purchase = await MiningPurchaseRequest.findOne({
      where: { 
        id: id,
        user_id: userId 
      },
      attributes: [
        'id', 'user_id', 'package_id', 'amount', 'currency', 'status',
        'payment_method', 'admin_id', 'admin_notes', 'rejection_reason',
        'user_mining_id', 'activated_at', 'reviewed_at', 'refunded_at',
        'metadata', 'created_at', 'updated_at'
      ],
      include: [
        {
          model: MiningPackage,
          as: 'package'
        },
        {
          model: User,
          as: 'admin',
          attributes: ['id', 'username', 'email'],
          required: false
        },
        {
          model: UserMining,
          as: 'mining_session',
          required: false
        }
      ]
    });

    if (!purchase) {
      return res.status(404).json({ error: 'Purchase request not found' });
    }

    res.json({
      success: true,
      data: purchase
    });

  } catch (error) {
    console.error('Get purchase request error:', error);
    res.status(500).json({ 
      error: 'Failed to fetch purchase request',
      details: error.message 
    });
  }
});

/**
 * @route   GET /api/v1/mining/active-plans
 * @desc    Get user's active mining plans
 * @access  Private (User)
 */
router.get('/active-plans', auth, async (req, res) => {
  try {
    const userId = req.user.id;

    const activePlans = await UserMining.findAll({
      where: {
        user_id: userId,
        status: 'active'
      },
      include: [
        {
          model: MiningPackage,
          as: 'package',
          attributes: ['id', 'name', 'type', 'price', 'hash_rate', 'duration_days']
        }
      ],
      order: [['created_at', 'DESC']]
    });

    res.json({
      success: true,
      data: activePlans,
      count: activePlans.length
    });

  } catch (error) {
    console.error('Get active plans error:', error);
    res.status(500).json({ 
      error: 'Failed to fetch active plans',
      details: error.message 
    });
  }
});

/**
 * @route   GET /api/v1/mining/packages
 * @desc    Get available mining packages
 * @access  Public
 */
router.get('/packages', async (req, res) => {
  try {
    const packages = await MiningPackage.findAll({
      where: { is_active: true },
      order: [['price', 'ASC']],
      attributes: { exclude: ['created_at', 'updated_at'] }
    });

    res.json({
      success: true,
      data: packages,
      count: packages.length
    });

  } catch (error) {
    console.error('Get packages error:', error);
    res.status(500).json({ 
      error: 'Failed to fetch mining packages',
      details: error.message 
    });
  }
});

/**
 * @route   GET /api/v1/mining/stats
 * @desc    Get user's mining statistics
 * @access  Private (User)
 */
router.get('/stats/summary', auth, async (req, res) => {
  try {
    const userId = req.user.id;

    // Purchase request stats
    const purchaseStats = await MiningPurchaseRequest.findAll({
      where: { user_id: userId },
      attributes: [
        'status',
        [db.sequelize.fn('COUNT', db.sequelize.col('id')), 'count'],
        [db.sequelize.fn('SUM', db.sequelize.col('amount')), 'total_amount']
      ],
      group: ['status'],
      raw: true
    });

    // Active mining stats
    const activeMining = await UserMining.findAll({
      where: { 
        user_id: userId,
        status: 'active'
      },
      attributes: [
        [db.sequelize.fn('COUNT', db.sequelize.col('id')), 'count'],
        [db.sequelize.fn('SUM', db.sequelize.col('total_mined')), 'total_mined']
      ],
      raw: true
    });

    const summary = {
      purchases: {
        pending: { count: 0, amount: 0 },
        active: { count: 0, amount: 0 },
        rejected: { count: 0, amount: 0 }
      },
      mining: {
        active_plans: activeMining[0]?.count || 0,
        total_mined: activeMining[0]?.total_mined || 0
      }
    };

    purchaseStats.forEach(stat => {
      if (summary.purchases[stat.status]) {
        summary.purchases[stat.status] = {
          count: parseInt(stat.count),
          amount: parseFloat(stat.total_amount || 0)
        };
      }
    });

    res.json({
      success: true,
      data: summary
    });

  } catch (error) {
    console.error('Get mining stats error:', error);
    res.status(500).json({ 
      error: 'Failed to fetch mining statistics',
      details: error.message 
    });
  }
});

module.exports = router;
