/**
 * Create Test Users for Wallet Testing
 * Run: node src/scripts/createTestUsers.js
 */

require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const bcrypt = require('bcryptjs');
const db = require('../models/sequelize');
const blockchainService = require('../services/blockchain');
const CryptoUtils = require('../utils/cryptoUtils');

async function createTestUsers() {
    console.log('\n╔════════════════════════════════════════════════════════╗');
    console.log('║   👥 CREATING TEST USERS                               ║');
    console.log('╚════════════════════════════════════════════════════════╝\n');

    try {
        // Connect to database
        console.log('1️⃣ Connecting to database...');
        await db.sequelize.authenticate();
        console.log('✅ Connected to SQL Server\n');

        // Sync database to create new tables
        console.log('2️⃣ Syncing database schema...');
        await db.sequelize.sync({ force: false, alter: true });
        console.log('✅ Database synced\n');

        const testUsers = [
            {
                email: 'testuser1@blockdigit.com',
                username: 'testuser1',
                firstName: 'Test',
                lastName: 'User1',
                password: 'Test123456!'
            },
            {
                email: 'testuser2@blockdigit.com',
                username: 'testuser2',
                firstName: 'Test',
                lastName: 'User2',
                password: 'Test123456!'
            }
        ];

        for (let i = 0; i < testUsers.length; i++) {
            const userData = testUsers[i];
            console.log(`${3 + i}️⃣ Creating ${userData.username}...`);

            // Check if user exists
            const existingUser = await db.User.findOne({
                where: {
                    email: userData.email
                }
            });

            if (existingUser) {
                console.log(`⚠️  ${userData.username} already exists, skipping...\n`);
                continue;
            }

            // Generate referral code
            const referralCode = Math.random().toString(36).substring(2, 10).toUpperCase();

            // Create user
            const hashedPassword = await bcrypt.hash(userData.password, 12);
            const user = await db.User.create({
                email: userData.email,
                username: userData.username,
                password_hash: hashedPassword,
                first_name: userData.firstName,
                last_name: userData.lastName,
                role: 'user',
                is_active: true,
                email_verified: true, // Skip verification for testing
                kyc_status: 'approved', // Approve KYC for testing
                balance: 1000, // Give initial balance for testing
                referral_code: referralCode
            });

            // Generate wallet
            if (blockchainService) {
                const walletResult = blockchainService.generateWallet();
                if (walletResult.success) {
                    // Encrypt private key
                    const encryptedPrivateKey = CryptoUtils.encrypt(walletResult.privateKey);

                    // Save wallet to database
                    await db.UserWallet.create({
                        user_id: user.id,
                        network: 'ethereum',
                        address: walletResult.address,
                        encrypted_private_key: encryptedPrivateKey,
                        is_primary: true
                    });

                    // Also create WalletAddress entry
                    await db.WalletAddress.create({
                        user_id: user.id,
                        network: 'ethereum',
                        address: walletResult.address,
                        token_type: 'native',
                        is_verified: true,
                        is_primary: true
                    });

                    console.log(`✅ ${userData.username} created with wallet: ${walletResult.address}\n`);
                } else {
                    console.log(`❌ Failed to generate wallet for ${userData.username}\n`);
                }
            } else {
                console.log(`⚠️  Blockchain service not available, skipping wallet creation for ${userData.username}\n`);
            }
        }

        console.log('🎉 Test users creation completed!\n');
        console.log('Login credentials:');
        console.log('testuser1@blockdigit.com / Test123456!');
        console.log('testuser2@blockdigit.com / Test123456!\n');

    } catch (error) {
        console.error('❌ Error creating test users:', error);
        process.exit(1);
    } finally {
        await db.sequelize.close();
    }
}

createTestUsers();
