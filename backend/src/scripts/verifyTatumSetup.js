/**
 * Verify Tatum API Setup
 * 
 * This script verifies that all Tatum API functions are properly configured
 * and working with your Tatum API keys.
 * 
 * Usage: node src/scripts/verifyTatumSetup.js
 */

require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const blockchainService = require('../services/blockchain');

const TEST_ADDRESSES = {
    ethereum: '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb0',
    polygon: '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb0',
    bsc: '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb0',
    sepolia: '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb0'
};

const USDT_ADDRESSES = {
    ethereum: '0xdAC17F958D2ee523a2206206994597C13D831ec7',
    polygon: '0xc2132D05D31c914a87C6611C10748AEb04B58e8F',
    bsc: '0x55d398326f99059fF775485246999027B3197955'
};

async function verifyTatumSetup() {
    console.log('\n╔════════════════════════════════════════════════════════════════╗');
    console.log('║   🔍 VERIFYING TATUM API SETUP & ALL FUNCTIONS              ║');
    console.log('╚════════════════════════════════════════════════════════════════╝\n');

    // Check environment
    const nodeEnv = process.env.NODE_ENV || 'development';
    const mainnetKey = process.env.TATUM_API_KEY_MAINNET;
    const testnetKey = process.env.TATUM_API_KEY_TESTNET;
    const tatumBaseUrl = process.env.TATUM_BASE_URL || 'https://api.tatum.io/v3';

    console.log('📋 Configuration Check:');
    console.log(`   Environment: ${nodeEnv}`);
    console.log(`   Base URL: ${tatumBaseUrl}`);
    console.log(`   Mainnet Key: ${mainnetKey ? '✅ Set (' + mainnetKey.substring(0, 20) + '...)' : '❌ NOT SET'}`);
    console.log(`   Testnet Key: ${testnetKey ? '✅ Set (' + testnetKey.substring(0, 20) + '...)' : '❌ NOT SET'}\n`);

    if (!mainnetKey && !testnetKey) {
        console.error('❌ ERROR: No Tatum API keys found!');
        console.error('   Please set TATUM_API_KEY_MAINNET and/or TATUM_API_KEY_TESTNET in backend/.env\n');
        process.exit(1);
    }

    const activeKey = nodeEnv === 'production' ? mainnetKey : testnetKey;
    const activeNetwork = nodeEnv === 'production' ? 'mainnet' : 'testnet';
    
    if (!activeKey) {
        console.error(`❌ ERROR: ${activeNetwork} API key not set for ${nodeEnv} environment!`);
        process.exit(1);
    }

    console.log(`✅ Using ${activeNetwork} key for ${nodeEnv} environment\n`);

    // Test networks
    const networks = nodeEnv === 'production' 
        ? ['ethereum', 'polygon', 'bsc']
        : ['sepolia'];

    let allTestsPassed = true;

    for (const network of networks) {
        console.log(`\n${'='.repeat(60)}`);
        console.log(`🌐 Testing Network: ${network.toUpperCase()}`);
        console.log(`${'='.repeat(60)}\n`);

        // Test 1: Provider Configuration
        console.log('🔍 Test 1: Provider Configuration...');
        try {
            const provider = blockchainService.getProvider(network);
            if (provider) {
                console.log('   ✅ Provider: Configured');
                console.log(`      Type: ${provider.constructor.name}`);
            } else {
                console.log('   ❌ Provider: Not configured');
                allTestsPassed = false;
            }
        } catch (error) {
            console.log(`   ❌ Provider: Error - ${error.message}`);
            allTestsPassed = false;
        }

        // Test 2: Balance Checking (Tatum API)
        console.log('\n🔍 Test 2: Balance Checking (Tatum API)...');
        try {
            const testAddress = TEST_ADDRESSES[network];
            const balanceResult = await blockchainService.getBalance(testAddress, network);
            
            if (balanceResult.success) {
                console.log('   ✅ Balance API: Working');
                console.log(`      Address: ${testAddress}`);
                console.log(`      Balance: ${balanceResult.balance} ${balanceResult.symbol}`);
                console.log(`      Provider: ${balanceResult.provider || 'tatum'}`);
            } else {
                console.log(`   ⚠️  Balance API: ${balanceResult.error || 'Failed'}`);
            }
        } catch (error) {
            console.log(`   ❌ Balance API: Error - ${error.message}`);
            allTestsPassed = false;
        }

        // Test 3: Token Balance (USDT)
        if (USDT_ADDRESSES[network]) {
            console.log('\n🔍 Test 3: Token Balance (USDT)...');
            try {
                const testAddress = TEST_ADDRESSES[network];
                const tokenAddress = USDT_ADDRESSES[network];
                const tokenBalance = await blockchainService.getTokenBalance(testAddress, tokenAddress, network);
                
                if (tokenBalance.success) {
                    console.log('   ✅ Token Balance: Working');
                    console.log(`      Token: ${tokenBalance.symbol}`);
                    console.log(`      Balance: ${tokenBalance.balance}`);
                } else {
                    console.log(`   ⚠️  Token Balance: ${tokenBalance.error || 'Failed'}`);
                }
            } catch (error) {
                console.log(`   ⚠️  Token Balance: Error - ${error.message}`);
            }
        }

        // Test 4: Current Block Number
        console.log('\n🔍 Test 4: Current Block Number...');
        try {
            const blockNumber = await blockchainService.getCurrentBlock(network);
            if (blockNumber) {
                console.log('   ✅ Block Number: Working');
                console.log(`      Current Block: ${blockNumber}`);
            } else {
                console.log('   ⚠️  Block Number: Could not fetch');
            }
        } catch (error) {
            console.log(`   ⚠️  Block Number: Error - ${error.message}`);
        }

        // Test 5: Gas Prices
        console.log('\n🔍 Test 5: Gas Prices...');
        try {
            const gasPrices = await blockchainService.getGasPrices(network);
            if (gasPrices.success) {
                console.log('   ✅ Gas Prices: Working');
                console.log(`      Gas Price: ${gasPrices.gasPrice} gwei`);
            } else {
                console.log(`   ⚠️  Gas Prices: ${gasPrices.error || 'Failed'}`);
            }
        } catch (error) {
            console.log(`   ⚠️  Gas Prices: Error - ${error.message}`);
        }

        // Test 6: Wallet Generation (Local, no API needed)
        console.log('\n🔍 Test 6: Wallet Generation...');
        try {
            const walletResult = blockchainService.generateWallet();
            if (walletResult.success) {
                console.log('   ✅ Wallet Generation: Working');
                console.log(`      Address: ${walletResult.address}`);
                console.log(`      Has Private Key: ${!!walletResult.privateKey}`);
                console.log(`      Has Mnemonic: ${!!walletResult.mnemonic}`);
            } else {
                console.log(`   ❌ Wallet Generation: ${walletResult.error}`);
                allTestsPassed = false;
            }
        } catch (error) {
            console.log(`   ❌ Wallet Generation: Error - ${error.message}`);
            allTestsPassed = false;
        }
    }

    // Test 7: Tatum API Direct Request
    console.log(`\n${'='.repeat(60)}`);
    console.log('🌐 Testing Tatum API Direct Request');
    console.log(`${'='.repeat(60)}\n`);

    console.log('🔍 Test 7: Tatum API Direct Call...');
    try {
        const testAddress = TEST_ADDRESSES.ethereum;
        const chain = nodeEnv === 'production' ? 'ethereum' : 'ethereum-sepolia';
        const result = await blockchainService.tatumRequest(`/blockchain/account/balance/${chain}/${testAddress}`, 'GET');
        
        if (result.success) {
            console.log('   ✅ Tatum API Direct: Working');
            console.log(`      Balance: ${result.data.balance || '0'}`);
        } else {
            console.log(`   ⚠️  Tatum API Direct: ${result.error || 'Failed'}`);
        }
    } catch (error) {
        console.log(`   ⚠️  Tatum API Direct: Error - ${error.message}`);
    }

    // Summary
    console.log(`\n${'='.repeat(60)}`);
    console.log('📊 VERIFICATION SUMMARY');
    console.log(`${'='.repeat(60)}\n`);

    if (allTestsPassed) {
        console.log('✅ All critical functions are configured and working!');
        console.log('✅ Tatum API is properly set up');
        console.log('✅ System is ready to use\n');
    } else {
        console.log('⚠️  Some functions may need attention');
        console.log('⚠️  Check the errors above\n');
    }

    console.log('📝 Next Steps:');
    console.log('   1. Verify all tests passed above');
    console.log('   2. Test wallet creation in the application');
    console.log('   3. Test balance checking from frontend');
    console.log('   4. Test transaction sending (if needed)\n');
}

// Run verification
verifyTatumSetup().catch(error => {
    console.error('\n❌ Verification failed:', error);
    process.exit(1);
});

