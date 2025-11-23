/**
 * Create Test Users Directly in Database
 */

require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const bcrypt = require('bcryptjs');
const db = require('../models/sequelize');
let blockchainService, CryptoUtils;

try {
    blockchainService = require('../services/blockchain');
    CryptoUtils = require('../utils/cryptoUtils');
    console.log('✅ Services loaded');
} catch (error) {
    console.log('⚠️  Services not available:', error.message);
}

async function createTestUsersDirect() {
    console.log('\nCreating test users directly...\n');

    try {
        await db.sequelize.authenticate();
        console.log('✅ Database connected');

        // Check if test users exist
        const existingUser1 = await db.User.findOne({ where: { email: 'testuser1@blockdigit.com' } });
        const existingUser2 = await db.User.findOne({ where: { email: 'testuser2@blockdigit.com' } });

        if (!existingUser1 || !existingUser2) {
            console.log('Creating missing test users...');
        } else {
            console.log('✅ Test users already exist');
            return;
        }

        // Create test users
        const users = [
            {
                email: 'testuser1@blockdigit.com',
                username: 'testuser1',
                first_name: 'Test',
                last_name: 'User1',
                password_hash: await bcrypt.hash('Test123456!', 12),
                role: 'user',
                is_active: true,
                email_verified: true,
                kyc_status: 'approved',
                balance: 1000,
                referral_code: 'TEST001'
            },
            {
                email: 'testuser2@blockdigit.com',
                username: 'testuser2',
                first_name: 'Test',
                last_name: 'User2',
                password_hash: await bcrypt.hash('Test123456!', 12),
                role: 'user',
                is_active: true,
                email_verified: true,
                kyc_status: 'approved',
                balance: 500,
                referral_code: 'TEST002'
            }
        ];

        const createdUsers = [];
        for (const userData of users) {
            const [user, created] = await db.User.findOrCreate({
                where: { email: userData.email },
                defaults: userData
            });

            console.log(`${created ? '✅ Created' : '⚠️  Found existing'} user: ${userData.username}`);

            // Check if user has a wallet
            const existingWallet = await db.UserWallet.findOne({
                where: { user_id: user.id, network: 'ethereum' }
            });

            if (!existingWallet) {
                if (blockchainService) {
                    console.log('   Generating wallet...');
                    // Generate wallet
                    const walletResult = blockchainService.generateWallet();
                    if (walletResult.success) {
                        const encryptedPrivateKey = CryptoUtils.encrypt(walletResult.privateKey);

                        // Create UserWallet
                        await db.UserWallet.create({
                            user_id: user.id,
                            network: 'ethereum',
                            address: walletResult.address,
                            encrypted_private_key: encryptedPrivateKey,
                            is_primary: true
                        });

                        // Create WalletAddress for compatibility
                        await db.WalletAddress.findOrCreate({
                            where: {
                                user_id: user.id,
                                network: 'ethereum',
                                token_type: 'native'
                            },
                            defaults: {
                                user_id: user.id,
                                network: 'ethereum',
                                address: walletResult.address,
                                token_type: 'native',
                                is_verified: true,
                                is_primary: true
                            }
                        });

                        console.log(`   ✅ Wallet created: ${walletResult.address}`);
                    } else {
                        console.log('   ❌ Wallet generation failed');
                    }
                } else {
                    console.log('   ⚠️  Blockchain service not available');
                }
            } else {
                console.log(`   ✅ Wallet exists: ${existingWallet.address}`);
            }

            createdUsers.push(user);
        }

        console.log('\n🎉 Test users setup complete!');
        console.log('\nLogin credentials:');
        console.log('testuser1@blockdigit.com / Test123456!');
        console.log('testuser2@blockdigit.com / Test123456!');

        if (createdUsers.length >= 2) {
            const user1Wallet = await db.UserWallet.findOne({ where: { user_id: createdUsers[0].id } });
            const user2Wallet = await db.UserWallet.findOne({ where: { user_id: createdUsers[1].id } });

            if (user1Wallet && user2Wallet) {
                console.log('\nWallet Addresses:');
                console.log(`testuser1: ${user1Wallet.address}`);
                console.log(`testuser2: ${user2Wallet.address}`);
            }
        }

    } catch (error) {
        console.error('❌ Error:', error);
    } finally {
        await db.sequelize.close();
    }
}

createTestUsersDirect();
