/**
 * Migration Script: Add Non-Custodial Wallets for Existing Users
 * 
 * This script creates non-custodial wallets for all existing users who don't have one.
 * Run this script once to migrate existing users to the non-custodial wallet system.
 * 
 * Usage: node src/scripts/migrateExistingUsersToNonCustodial.js
 */

require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const db = require('../models');
const blockchainService = require('../services/blockchain');
const CryptoUtils = require('../utils/cryptoUtils');

async function migrateExistingUsers() {
    console.log('\n🚀 Starting migration: Adding non-custodial wallets for existing users...\n');

    try {
        await db.sequelize.authenticate();
        console.log('✅ Database connection established\n');

        const { User, UserWallet, WalletAddress } = db;

        // Get all users
        const users = await User.findAll({
            attributes: ['id', 'username', 'email']
        });

        console.log(`📊 Found ${users.length} users in the database\n`);

        let createdCount = 0;
        let skippedCount = 0;
        let errorCount = 0;

        for (const user of users) {
            try {
                // Check if user already has a wallet for Ethereum network
                const existingWallet = await UserWallet.findOne({
                    where: {
                        user_id: user.id,
                        network: 'ethereum',
                        is_primary: true
                    }
                });

                if (existingWallet) {
                    console.log(`⏭️  User ${user.username} (${user.email}) already has a wallet: ${existingWallet.address}`);
                    skippedCount++;
                    continue;
                }

                // Generate new wallet
                if (!blockchainService) {
                    console.error('❌ Blockchain service not available');
                    process.exit(1);
                }

                const walletResult = blockchainService.generateWallet();

                if (!walletResult || !walletResult.success) {
                    console.error(`❌ Failed to generate wallet for user ${user.username}`);
                    errorCount++;
                    continue;
                }

                // Encrypt private key
                const encryptedPrivateKey = CryptoUtils.encrypt(walletResult.privateKey);

                // Create UserWallet entry
                const userWallet = await UserWallet.create({
                    user_id: user.id,
                    network: 'ethereum',
                    address: walletResult.address.toLowerCase(),
                    encrypted_private_key: encryptedPrivateKey,
                    is_primary: true
                });

                // Create WalletAddress entry
                await WalletAddress.findOrCreate({
                    where: {
                        user_id: user.id,
                        network: 'ethereum',
                        token_type: 'native'
                    },
                    defaults: {
                        user_id: user.id,
                        network: 'ethereum',
                        address: walletResult.address.toLowerCase(),
                        token_type: 'native',
                        is_verified: true,
                        is_primary: true
                    }
                });

                console.log(`✅ Created wallet for user ${user.username} (${user.email}): ${walletResult.address}`);
                createdCount++;

            } catch (error) {
                console.error(`❌ Error processing user ${user.username}:`, error.message);
                errorCount++;
            }
        }

        console.log('\n📈 Migration Summary:');
        console.log(`   ✅ Created: ${createdCount} wallets`);
        console.log(`   ⏭️  Skipped: ${skippedCount} users (already have wallets)`);
        console.log(`   ❌ Errors: ${errorCount} users`);
        console.log(`   📊 Total: ${users.length} users\n`);

        if (errorCount === 0) {
            console.log('🎉 Migration completed successfully!\n');
        } else {
            console.log('⚠️  Migration completed with some errors. Please review the output above.\n');
        }

    } catch (error) {
        console.error('❌ Migration error:', error);
        process.exit(1);
    } finally {
        await db.sequelize.close();
    }
}

// Run migration
migrateExistingUsers();

