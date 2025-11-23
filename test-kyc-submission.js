const axios = require('axios');

const API_URL = 'http://localhost:5000/api/v1';

async function testKYCSubmission() {
    try {
        console.log('🔐 Step 1: Logging in as test user...');
        
        // Login to get token
        const loginResponse = await axios.post(`${API_URL}/auth/login`, {
            login: 'testuser@example.com',
            password: 'Test123!@#'
        });

        if (!loginResponse.data.success) {
            console.error('❌ Login failed:', loginResponse.data.message);
            return;
        }

        const token = loginResponse.data.data.tokens.accessToken;
        const userId = loginResponse.data.data.user.id;
        console.log('✅ Login successful!');
        console.log('👤 User ID:', userId);
        console.log('🎫 Token:', token.substring(0, 20) + '...');

        // Configure axios with auth token
        const authAxios = axios.create({
            baseURL: API_URL,
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });

        console.log('\n📝 Step 2: Submitting KYC Information...');
        
        // Submit KYC - Basic Information
        const kycSubmit = await authAxios.post('/kyc/submit', {
            firstName: 'John',
            lastName: 'Doe',
            dateOfBirth: '1990-05-15',
            country: 'United States',
            phoneNumber: '+15550123456'
        });

        console.log('✅ KYC submitted:', kycSubmit.data.message);
        console.log('   KYC Status:', kycSubmit.data.data.kycStatus);
        console.log('   KYC Level:', kycSubmit.data.data.kycLevel);
        
        console.log('\n✅ KYC Submission Complete!');
        console.log('═══════════════════════════════════════');
        
        console.log('\n🎯 Next Steps:');
        console.log('   1. Login to admin panel: http://localhost:3000/admin/login');
        console.log('   2. Use admin credentials:');
        console.log('      Email: admin@blockdigit.com');
        console.log('      Password: Admin@BlockDigit2025!');
        console.log('   3. Navigate to KYC Management section');
        console.log('   4. Review and approve the KYC submission for testuser@example.com');
        console.log('\n✨ Test user KYC data is ready for admin review!');

    } catch (error) {
        console.error('\n❌ Error during KYC submission:');
        if (error.response) {
            console.error('   Status:', error.response.status);
            console.error('   Message:', error.response.data.message || error.response.data);
            console.error('   Details:', JSON.stringify(error.response.data, null, 2));
        } else {
            console.error('   Error:', error.message);
        }
    }
}

// Run the test
console.log('🚀 Starting KYC Submission Test...\n');
testKYCSubmission();
