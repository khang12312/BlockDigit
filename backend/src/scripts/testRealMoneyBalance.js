/**
 * Test Real Money Balance Check
 * 
 * This script tests if the system can detect real money on a wallet address
 * Useful for testing after sending from Binance
 * 
 * Usage: node src/scripts/testRealMoneyBalance.js <wallet_address> <network>
 * Example: node src/scripts/testRealMoneyBalance.js 0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb0 ethereum
 */

require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const blockchainService = require('../services/blockchain');

async function testRealMoneyBalance() {
    console.log('\n╔════════════════════════════════════════════════════════════════╗');
    console.log('║   💰 REAL MONEY BALANCE CHECK TEST                          ║');
    console.log('╚════════════════════════════════════════════════════════════════╝\n');

    const walletAddress = process.argv[2];
    const network = process.argv[3] || 'ethereum';

    if (!walletAddress) {
        console.error('❌ ERROR: Wallet address required!');
        console.error('\nUsage:');
        console.error('  node src/scripts/testRealMoneyBalance.js <wallet_address> [network]');
        console.error('\nExample:');
        console.error('  node src/scripts/testRealMoneyBalance.js 0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb0 ethereum');
        console.error('  node src/scripts/testRealMoneyBalance.js 0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb0 polygon');
        console.error('  node src/scripts/testRealMoneyBalance.js 0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb0 bsc\n');
        process.exit(1);
    }

    // Validate address format
    if (!/^0x[a-fA-F0-9]{40}$/.test(walletAddress)) {
        console.error('❌ ERROR: Invalid wallet address format!');
        console.error('   Address must be 42 characters starting with 0x\n');
        process.exit(1);
    }

    const nodeEnv = process.env.NODE_ENV || 'development';
    const activeKey = nodeEnv === 'production' ? process.env.TATUM_API_KEY_MAINNET : process.env.TATUM_API_KEY_TESTNET;
    const keyType = nodeEnv === 'production' ? 'MAINNET' : 'TESTNET';

    console.log('📋 Configuration:');
    console.log(`   Environment: ${nodeEnv}`);
    console.log(`   Tatum Key: ${keyType} ${activeKey ? '✅ Set' : '❌ NOT SET'}`);
    console.log(`   Network: ${network}`);
    console.log(`   Wallet Address: ${walletAddress}\n`);

    if (!activeKey) {
        console.error(`❌ ERROR: TATUM_API_KEY_${keyType} is not set!`);
        console.error(`   Current NODE_ENV: ${nodeEnv}`);
        console.error(`   Please set TATUM_API_KEY_${keyType} in your .env file\n`);
        process.exit(1);
    }

    if (nodeEnv !== 'production') {
        console.warn('⚠️  WARNING: NODE_ENV is not "production"');
        console.warn('   You are using TESTNET key. For real money, set NODE_ENV=production\n');
    }

    console.log('🔍 Checking Balance...\n');

    try {
        // Check native balance
        console.log('1️⃣  Checking Native Balance...');
        const nativeBalance = await blockchainService.getBalance(walletAddress, network);
        
        if (nativeBalance.success) {
            console.log('   ✅ Balance Check: SUCCESS');
            console.log(`   Network: ${nativeBalance.network}`);
            console.log(`   Address: ${nativeBalance.address}`);
            console.log(`   Balance: ${nativeBalance.balance} ${nativeBalance.symbol}`);
            console.log(`   Provider: ${nativeBalance.provider || 'tatum'}`);
            
            const balanceNum = parseFloat(nativeBalance.balance);
            if (balanceNum > 0) {
                console.log(`   💰 Funds Detected: ${nativeBalance.balance} ${nativeBalance.symbol}`);
            } else {
                console.log('   ⚠️  Balance is 0 - No funds received yet');
            }
        } else {
            console.log('   ❌ Balance Check: FAILED');
            console.log(`   Error: ${nativeBalance.error || 'Unknown error'}`);
        }

        // Check USDT balance if on supported network
        const USDT_ADDRESSES = {
            ethereum: '0xdAC17F958D2ee523a2206206994597C13D831ec7',
            polygon: '0xc2132D05D31c914a87C6611C10748AEb04B58e8F',
            bsc: '0x55d398326f99059fF775485246999027B3197955'
        };

        if (USDT_ADDRESSES[network]) {
            console.log('\n2️⃣  Checking USDT Balance...');
            const usdtBalance = await blockchainService.getTokenBalance(
                walletAddress,
                USDT_ADDRESSES[network],
                network
            );

            if (usdtBalance.success) {
                console.log('   ✅ USDT Balance Check: SUCCESS');
                console.log(`   Balance: ${usdtBalance.balance} ${usdtBalance.symbol}`);
                
                const usdtNum = parseFloat(usdtBalance.balance);
                if (usdtNum > 0) {
                    console.log(`   💰 USDT Detected: ${usdtBalance.balance} ${usdtBalance.symbol}`);
                } else {
                    console.log('   ⚠️  USDT Balance is 0');
                }
            } else {
                console.log('   ⚠️  USDT Balance Check: Failed or no USDT');
                console.log(`   Error: ${usdtBalance.error || 'No USDT balance'}`);
            }
        }

        // Summary
        console.log('\n╔════════════════════════════════════════════════════════════════╗');
        console.log('║   📊 BALANCE SUMMARY                                           ║');
        console.log('╚════════════════════════════════════════════════════════════════╝\n');

        const nativeBal = parseFloat(nativeBalance.balance || 0);
        if (nativeBal > 0) {
            console.log(`✅ Native Balance: ${nativeBalance.balance} ${nativeBalance.symbol}`);
        } else {
            console.log(`⚠️  Native Balance: 0 ${nativeBalance.symbol} (No funds yet)`);
        }

        console.log(`\n📍 Network: ${network}`);
        console.log(`📍 Address: ${walletAddress}`);
        console.log(`📍 Provider: ${nativeBalance.provider || 'tatum'}\n`);

        if (nativeBal > 0) {
            console.log('🎉 Funds detected! Your wallet has received the transfer!');
        } else {
            console.log('⏳ No funds detected yet. Please wait for:');
            console.log('   1. Binance to process withdrawal (5-30 min)');
            console.log('   2. Blockchain confirmation (1-5 min)');
            console.log('   3. Then run this script again\n');
        }

    } catch (error) {
        console.error('\n❌ Error checking balance:', error.message);
        console.error('   Please check:');
        console.error('   1. Tatum API key is correct');
        console.error('   2. Network is correct');
        console.error('   3. Wallet address is correct');
        console.error('   4. Backend is running\n');
        process.exit(1);
    }
}

// Run test
testRealMoneyBalance();

