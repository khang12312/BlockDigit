const axios = require('axios');

const API_URL = 'http://localhost:5000/api/v1';

async function testAdminKYC() {
    try {
        console.log('🔐 Step 1: Admin Login...');
        
        // Admin login
        const loginResponse = await axios.post(`${API_URL}/admin/login`, {
            email: 'admin@blockdigit.com',
            password: 'Admin@BlockDigit2025!'
        });

        const adminToken = loginResponse.data.data.token;
        console.log('✅ Admin logged in successfully');

        // Configure axios with admin token
        const adminAxios = axios.create({
            baseURL: API_URL,
            headers: {
                'Authorization': `Bearer ${adminToken}`,
                'Content-Type': 'application/json'
            }
        });

        console.log('\n📊 Step 2: Fetching KYC Stats...');
        const statsResponse = await adminAxios.get('/admin/kyc/stats');
        console.log('KYC Statistics:');
        console.log(JSON.stringify(statsResponse.data.data, null, 2));

        console.log('\n📋 Step 3: Fetching Pending KYC Submissions...');
        const pendingResponse = await adminAxios.get('/admin/kyc/pending?page=1&limit=20');
        console.log('Pending KYC Submissions:', pendingResponse.data.data.users.length);
        
        if (pendingResponse.data.data.users.length > 0) {
            console.log('\n✅ Found KYC submissions:');
            pendingResponse.data.data.users.forEach((user, index) => {
                console.log(`\n${index + 1}. User: ${user.username} (${user.email})`);
                console.log(`   Name: ${user.first_name} ${user.last_name}`);
                console.log(`   KYC Level: ${user.kyc_level}`);
                console.log(`   KYC Status: ${user.kyc_status}`);
                console.log(`   Country: ${user.country}`);
                console.log(`   Phone: ${user.phone_number}`);
                console.log(`   DOB: ${user.date_of_birth}`);
            });
        } else {
            console.log('\n⚠️  No pending KYC submissions found');
        }

        console.log('\n✅ Test Complete!');
        console.log('═══════════════════════════════════════');
        console.log('🎯 The KYC data should now be visible in the admin panel at:');
        console.log('   http://localhost:3000/admin/kyc');

    } catch (error) {
        console.error('\n❌ Error:');
        if (error.response) {
            console.error('Status:', error.response.status);
            console.error('Data:', JSON.stringify(error.response.data, null, 2));
        } else {
            console.error(error.message);
            console.error(error.stack);
        }
    }
}

testAdminKYC();
