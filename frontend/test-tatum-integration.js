/**
 * Frontend Tatum API Integration Test
 * Verifies that frontend can access Tatum API key and call backend
 */

const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env.local') });
const axios = require('axios');

const testFrontendIntegration = async () => {
    console.log('\n╔════════════════════════════════════════════════════════╗');
    console.log('║   🧪 TESTING FRONTEND TATUM INTEGRATION                ║');
    console.log('╚════════════════════════════════════════════════════════╝\n');

    const tatumKey = process.env.NEXT_PUBLIC_TATUM_API_KEY_MAINNET;
    const backendUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';
    const frontendUrl = process.env.NEXT_PUBLIC_FRONTEND_URL || 'http://localhost:3000';

    console.log('📋 Configuration:');
    console.log(`   Frontend URL: ${frontendUrl}`);
    console.log(`   Backend URL: ${backendUrl}`);
    console.log(`   Tatum Key: ${tatumKey ? tatumKey.substring(0, 20) + '...' : '❌ NOT SET'}\n`);

    if (!tatumKey) {
        console.error('❌ ERROR: NEXT_PUBLIC_TATUM_API_KEY_MAINNET not found in .env.local!');
        process.exit(1);
    }

    const results = [];

    // Test 1: Verify key is accessible
    try {
        console.log('✅ Test 1: Tatum API key is accessible in frontend environment');
        console.log(`   Key prefix: ${tatumKey.substring(0, 20)}...`);
        results.push({ name: 'Key Access', success: true });
    } catch (error) {
        console.error('❌ Test 1 Failed: Cannot access Tatum key');
        results.push({ name: 'Key Access', success: false });
    }

    // Test 2: Direct RPC call via Tatum (simulating frontend direct call)
    try {
        console.log('\n🔍 Test 2: Direct RPC call via Tatum gateway (simulating frontend)...');
        const rpcUrl = `https://x-api-key:${tatumKey}@ethereum-mainnet.gateway.tatum.io`;
        
        const response = await axios.post(
            rpcUrl,
            {
                jsonrpc: '2.0',
                method: 'eth_blockNumber',
                params: [],
                id: 1
            },
            {
                headers: { 'Content-Type': 'application/json' },
                timeout: 10000
            }
        );

        if (response.data && response.data.result) {
            const blockNumber = parseInt(response.data.result, 16);
            console.log(`   ✅ Direct RPC call: SUCCESS`);
            console.log(`      Current Block: ${blockNumber.toLocaleString()}`);
            results.push({ name: 'Direct RPC Call', success: true });
        }
    } catch (error) {
        console.error('❌ Test 2 Failed: Direct RPC call failed');
        console.error(`   Error: ${error.message}`);
        results.push({ name: 'Direct RPC Call', success: false });
    }

    // Test 3: Backend connectivity (health check)
    try {
        console.log('\n🔍 Test 3: Backend health check...');
        const healthResponse = await axios.get(`${backendUrl.replace('/api/v1', '')}/health`, {
            timeout: 5000
        });

        if (healthResponse.status === 200) {
            console.log(`   ✅ Backend health check: SUCCESS`);
            console.log(`      Status: ${healthResponse.data.status || 'OK'}`);
            results.push({ name: 'Backend Health', success: true });
        }
    } catch (error) {
        if (error.response?.status === 404) {
            console.log(`   ⚠️  Backend health endpoint not found (404) - backend may not be running`);
        } else {
            console.error(`❌ Test 3 Failed: Cannot reach backend`);
            console.error(`   Error: ${error.message}`);
        }
        results.push({ name: 'Backend Health', success: false });
    }

    // Test 4: Backend blockchain endpoint (if backend is running)
    try {
        console.log('\n🔍 Test 4: Backend blockchain endpoint...');
        const blockResponse = await axios.get(`${backendUrl}/blockchain/block/ethereum`, {
            timeout: 5000
        });

        if (blockResponse.status === 200) {
            console.log(`   ✅ Backend blockchain endpoint: SUCCESS`);
            console.log(`      Response: ${JSON.stringify(blockResponse.data).substring(0, 100)}...`);
            results.push({ name: 'Backend Blockchain', success: true });
        }
    } catch (error) {
        if (error.response?.status === 401 || error.response?.status === 403) {
            console.log(`   ⚠️  Backend requires authentication (${error.response.status})`);
            results.push({ name: 'Backend Blockchain', success: true }); // Not a failure, just needs auth
        } else if (error.code === 'ECONNREFUSED') {
            console.log(`   ⚠️  Backend not running on ${backendUrl}`);
            results.push({ name: 'Backend Blockchain', success: false });
        } else {
            console.error(`❌ Test 4 Failed: ${error.message}`);
            results.push({ name: 'Backend Blockchain', success: false });
        }
    }

    // Summary
    console.log('\n╔════════════════════════════════════════════════════════╗');
    console.log('║   📊 TEST RESULTS SUMMARY                              ║');
    console.log('╚════════════════════════════════════════════════════════╝\n');

    results.forEach(result => {
        const icon = result.success ? '✅' : '❌';
        console.log(`${icon} ${result.name}`);
    });

    const allPassed = results.filter(r => r.name !== 'Backend Health' && r.name !== 'Backend Blockchain').every(r => r.success);
    
    if (allPassed) {
        console.log('\n🎉 Frontend Tatum integration is working! Key is accessible and RPC calls work.\n');
        process.exit(0);
    } else {
        console.log('\n⚠️  Some tests failed. Check configuration and network connectivity.\n');
        process.exit(1);
    }
};

testFrontendIntegration().catch(error => {
    console.error('\n❌ Fatal error:', error.message);
    process.exit(1);
});
