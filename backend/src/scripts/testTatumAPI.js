/**
 * Test Tatum API Connection
 * Verifies that Tatum API keys are working correctly
 */

const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });
const axios = require('axios');

const testTatumAPI = async () => {
    console.log('\n╔════════════════════════════════════════════════════════╗');
    console.log('║   🧪 TESTING TATUM API CONNECTION                      ║');
    console.log('╚════════════════════════════════════════════════════════╝\n');

    const mainnetKey = process.env.TATUM_API_KEY_MAINNET;
    const testnetKey = process.env.TATUM_API_KEY_TESTNET;
    const baseUrl = process.env.TATUM_BASE_URL || 'https://api.tatum.io/v3';
    const nodeEnv = process.env.NODE_ENV || 'development';

    console.log('📋 Configuration:');
    console.log(`   Environment: ${nodeEnv}`);
    console.log(`   Base URL: ${baseUrl}`);
    console.log(`   Mainnet Key: ${mainnetKey ? mainnetKey.substring(0, 20) + '...' : '❌ NOT SET'}`);
    console.log(`   Testnet Key: ${testnetKey ? testnetKey.substring(0, 20) + '...' : '❌ NOT SET'}\n`);

    if (!mainnetKey && !testnetKey) {
        console.error('❌ ERROR: No Tatum API keys found in environment variables!');
        console.error('   Please set TATUM_API_KEY_MAINNET and/or TATUM_API_KEY_TESTNET in your .env file\n');
        process.exit(1);
    }

    // Test function
    const testAPI = async (apiKey, network, testAddress = '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb') => {
        const rpcUrl = network === 'mainnet' 
            ? `https://x-api-key:${apiKey}@ethereum-mainnet.gateway.tatum.io`
            : `https://x-api-key:${apiKey}@ethereum-sepolia.gateway.tatum.io`;
        try {
            console.log(`\n🔍 Testing ${network} API...`);
            
            // Test 1: Get account balance (using RPC method)
            console.log(`   Test 1: Get account balance for ${testAddress.substring(0, 10)}...`);
            const balanceResponse = await axios.post(
                rpcUrl,
                {
                    jsonrpc: '2.0',
                    method: 'eth_getBalance',
                    params: [testAddress, 'latest'],
                    id: 1
                },
                {
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    timeout: 10000
                }
            );

            if (balanceResponse.data && balanceResponse.data.result) {
                const balanceWei = parseInt(balanceResponse.data.result, 16);
                const balanceEth = (balanceWei / 1e18).toFixed(6);
                console.log(`   ✅ Balance API: SUCCESS`);
                console.log(`      Balance: ${balanceEth} ETH`);
            }

            // Test 2: Get current block number (using RPC gateway)
            console.log(`   Test 2: Get current block number...`);
            const blockResponse = await axios.post(
                rpcUrl,
                {
                    jsonrpc: '2.0',
                    method: 'eth_blockNumber',
                    params: [],
                    id: 2
                },
                {
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    timeout: 10000
                }
            );

            if (blockResponse.data && blockResponse.data.result) {
                const blockNumber = parseInt(blockResponse.data.result, 16);
                console.log(`   ✅ RPC Gateway: SUCCESS`);
                console.log(`      Current Block: ${blockNumber.toLocaleString()}`);
            }

            // Test 3: Get gas prices
            console.log(`   Test 3: Get gas prices...`);
            const gasResponse = await axios.post(
                rpcUrl,
                {
                    jsonrpc: '2.0',
                    method: 'eth_gasPrice',
                    params: [],
                    id: 3
                },
                {
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    timeout: 10000
                }
            );

            if (gasResponse.data && gasResponse.data.result) {
                const gasPriceWei = parseInt(gasResponse.data.result, 16);
                const gasPriceGwei = (gasPriceWei / 1e9).toFixed(2);
                console.log(`   ✅ Gas Price API: SUCCESS`);
                console.log(`      Gas Price: ${gasPriceGwei} Gwei`);
            }

            return { success: true, network };
        } catch (error) {
            console.error(`   ❌ ${network} API Test Failed:`);
            if (error.response) {
                console.error(`      Status: ${error.response.status}`);
                console.error(`      Error: ${error.response.data?.message || error.response.data?.error?.message || 'Unknown error'}`);
            } else if (error.request) {
                console.error(`      Error: No response from server (timeout or network error)`);
            } else {
                console.error(`      Error: ${error.message}`);
            }
            return { success: false, network, error: error.message };
        }
    };

    const results = [];

    // Test Mainnet if key exists
    if (mainnetKey) {
        const result = await testAPI(mainnetKey, 'mainnet');
        results.push(result);
    }

    // Test Testnet if key exists
    if (testnetKey) {
        const result = await testAPI(testnetKey, 'testnet');
        results.push(result);
    }

    // Summary
    console.log('\n╔════════════════════════════════════════════════════════╗');
    console.log('║   📊 TEST RESULTS SUMMARY                              ║');
    console.log('╚════════════════════════════════════════════════════════╝\n');

    results.forEach(result => {
        if (result.success) {
            console.log(`✅ ${result.network.toUpperCase()}: All tests passed`);
        } else {
            console.log(`❌ ${result.network.toUpperCase()}: Tests failed`);
        }
    });

    const allPassed = results.every(r => r.success);
    
    if (allPassed) {
        console.log('\n🎉 All Tatum API tests passed! Your API keys are working correctly.\n');
        process.exit(0);
    } else {
        console.log('\n⚠️  Some tests failed. Please check your API keys and network connectivity.\n');
        process.exit(1);
    }
};

// Run tests
testTatumAPI().catch(error => {
    console.error('\n❌ Fatal error:', error.message);
    process.exit(1);
});

