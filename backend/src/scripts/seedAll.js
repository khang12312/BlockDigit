/**
 * Complete Database Seeding Script for SQL Server
 * Seeds: Admin, Mining Packages, System Settings
 * Run: npm run db:seed:all
 */

require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const bcrypt = require('bcryptjs');
const db = require('../models/sequelize');

async function seedAll() {
    console.log('\n╔════════════════════════════════════════════════════════╗');
    console.log('║   🌱 SEEDING DATABASE                                  ║');
    console.log('╚════════════════════════════════════════════════════════╝\n');
    
    try {
        // Connect to database
        console.log('1️⃣ Connecting to database...');
        await db.sequelize.authenticate();
        console.log('✅ Connected to SQL Server\n');
        
        // Sync database schema (create tables if they don't exist)
        // Note: Don't use alter: true with SQL Server as it has issues with UNIQUE constraints
        console.log('1.5️⃣ Syncing database schema...');
        await db.sequelize.sync({ force: false, alter: false });
        console.log('✅ Database schema synchronized\n');
        
        // Add missing columns to mining_packages if needed
        console.log('1.6️⃣ Checking mining_packages columns...');
        const queryInterface = db.sequelize.getQueryInterface();
        const { DataTypes } = require('sequelize');
        
        try {
            const tableDescription = await queryInterface.describeTable('mining_packages');
            const existingColumns = Object.keys(tableDescription);
            
            if (!existingColumns.includes('package_type')) {
                await queryInterface.addColumn('mining_packages', 'package_type', {
                    type: DataTypes.STRING(50),
                    allowNull: false,
                    defaultValue: 'standard'
                });
                console.log('✅ Added package_type column\n');
            }
            if (!existingColumns.includes('milestone_rewards')) {
                await queryInterface.addColumn('mining_packages', 'milestone_rewards', {
                    type: DataTypes.TEXT,
                    allowNull: true
                });
                console.log('✅ Added milestone_rewards column\n');
            }
            if (!existingColumns.includes('annual_roi_percentage')) {
                await queryInterface.addColumn('mining_packages', 'annual_roi_percentage', {
                    type: DataTypes.DECIMAL(5, 2),
                    allowNull: true
                });
                console.log('✅ Added annual_roi_percentage column\n');
            }
            console.log('✅ All mining_packages columns verified\n');
        } catch (error) {
            console.log('⚠️  Column check completed (may already exist)\n');
        }
        
        // Seed Super Admin (if environment variables are set)
        console.log('2️⃣ Creating Super Admin...');
        let existingAdmin;
        try {
            existingAdmin = await db.User.findOne({ where: { role: 'super_admin' } });
        } catch (error) {
            console.error('❌ Error querying users table:', error.message);
            console.error('💡 Make sure the database tables are created. Try running: npm run db:sync');
            throw error;
        }
        
        if (existingAdmin) {
            console.log('⚠️  Super Admin already exists, skipping...\n');
        } else {
            const adminEmail = process.env.ADMIN_EMAIL || 'admin@blockdigit.com';
            const adminPassword = process.env.ADMIN_PASSWORD || 'Admin@BlockDigit2025!';
            const adminUsername = process.env.ADMIN_USERNAME || 'superadmin';
            
            if (!adminEmail || !adminPassword) {
                console.log('⚠️  Admin credentials not configured in environment variables, skipping admin creation...\n');
            } else {
                const referralCode = Math.random().toString(36).substring(2, 10).toUpperCase();
                const hashedPassword = await bcrypt.hash(adminPassword, 12);
            
            await db.User.create({
                    email: adminEmail,
                    username: adminUsername,
                password_hash: hashedPassword,
                first_name: 'Super',
                last_name: 'Admin',
                role: 'super_admin',
                is_active: true,
                email_verified: true,
                kyc_status: 'approved',
                balance: 0,
                referral_code: referralCode
            });
            
            console.log('✅ Super Admin created\n');
        }
        }
        
        // Seed System Settings
        console.log('3️⃣ Seeding System Settings...');
        const { SystemSetting } = db;
        const { User } = db;
        const admin = await User.findOne({ where: { role: 'super_admin' } });
        const adminId = admin ? admin.id : null;
        
        const defaultSettings = [
            { key: 'platform_name', value: 'Block Digit Wallet', type: 'string', category: 'platform', description: 'Platform name' },
            { key: 'platform_email', value: 'support@blockdigit.com', type: 'string', category: 'platform', description: 'Support email' },
            { key: 'maintenance_mode', value: 'false', type: 'boolean', category: 'platform', description: 'Maintenance mode' },
            { key: 'mining_enabled', value: 'true', type: 'boolean', category: 'mining', description: 'Enable mining' },
            { key: 'staking_enabled', value: 'true', type: 'boolean', category: 'staking', description: 'Enable staking' },
            { key: 'withdrawal_enabled', value: 'true', type: 'boolean', category: 'withdrawal', description: 'Enable withdrawals' },
            { key: 'withdrawal_minimum_amount', value: '10', type: 'number', category: 'withdrawal', description: 'Min withdrawal' },
            { key: 'deposit_enabled', value: 'true', type: 'boolean', category: 'deposit', description: 'Enable deposits' },
            { key: 'deposit_minimum_amount', value: '19', type: 'number', category: 'deposit', description: 'Min deposit' },
            { key: 'referral_enabled', value: 'true', type: 'boolean', category: 'referral', description: 'Enable referrals' },
            { key: 'kyc_required_for_withdrawal', value: 'true', type: 'boolean', category: 'kyc', description: 'KYC for withdrawal' }
        ];
        
        let settingsCreated = 0;
        for (const setting of defaultSettings) {
            const [sysSetting, created] = await SystemSetting.findOrCreate({
                where: { setting_key: setting.key },
                defaults: {
                    setting_key: setting.key,
                    setting_value: setting.value,
                    setting_type: setting.type,
                    category: setting.category,
                    description: setting.description,
                    updated_by: adminId
                }
            });
            if (created) settingsCreated++;
        }
        console.log(`✅ Created/Updated ${settingsCreated} system settings\n`);
        
        // Seed Mining Packages
        console.log('4️⃣ Seeding Mining Packages...');
        const existingPackages = await db.MiningPackage.count();
        
        if (existingPackages > 0) {
            console.log('⚠️  Mining packages already exist, skipping...\n');
        } else {
            const packages = [
                // Regular Packages
                {
                    name: '$50 Starter Package',
                    package_type: 'standard',
                    price: 50,
                    reward_amount: 500,
                    reward_token: 'USDT.z',
                    duration_days: 365,
                    required_referrals: 6,
                    base_hash_rate: 1.0,
                    is_active: true,
                    description: 'Perfect for beginners to start their mining journey',
                    milestone_rewards: JSON.stringify({ "6": 100, "36": 150, "216": 250 }),
                    annual_roi_percentage: null
                },
                {
                    name: '$100 Growth Package',
                    package_type: 'standard',
                    price: 100,
                    reward_amount: 1000,
                    reward_token: 'USDT.z',
                    duration_days: 365,
                    required_referrals: 6,
                    base_hash_rate: 2.0,
                    is_active: true,
                    description: 'Grow your mining power with this package',
                    milestone_rewards: JSON.stringify({ "6": 200, "36": 300, "216": 500 }),
                    annual_roi_percentage: null
                },
                {
                    name: '$200 Advanced Package',
                    package_type: 'standard',
                    price: 200,
                    reward_amount: 2500,
                    reward_token: 'USDT.z',
                    duration_days: 365,
                    required_referrals: 6,
                    base_hash_rate: 4.0,
                    is_active: true,
                    description: 'Advanced mining for serious miners',
                    milestone_rewards: JSON.stringify({ "6": 500, "36": 750, "216": 1250 }),
                    annual_roi_percentage: null
                },
                {
                    name: '$350 Professional Package',
                    package_type: 'standard',
                    price: 350,
                    reward_amount: 5000,
                    reward_token: 'USDT.z',
                    duration_days: 365,
                    required_referrals: 6,
                    base_hash_rate: 7.0,
                    is_active: true,
                    description: 'Professional-grade mining package',
                    milestone_rewards: JSON.stringify({ "6": 1000, "36": 1500, "216": 2500 }),
                    annual_roi_percentage: null
                },
                {
                    name: '$500 Pro Package',
                    package_type: 'standard',
                    price: 500,
                    reward_amount: 8000,
                    reward_token: 'USDT.z',
                    duration_days: 365,
                    required_referrals: 6,
                    base_hash_rate: 10.0,
                    is_active: true,
                    description: 'Maximum mining power for professionals',
                    milestone_rewards: JSON.stringify({ "6": 1600, "36": 2400, "216": 4000 }),
                    annual_roi_percentage: null
                },
                // Premium Packages
                {
                    name: 'Basic Premium 12%',
                    package_type: 'premium',
                    price: 1000,
                    reward_amount: 120,
                    reward_token: 'USDT.z',
                    duration_days: 365,
                    required_referrals: 0,
                    base_hash_rate: 5.0,
                    is_active: true,
                    description: 'Passive income with 12% annual returns',
                    milestone_rewards: null,
                    annual_roi_percentage: 12.00
                },
                {
                    name: 'Silver Premium 15%',
                    package_type: 'premium',
                    price: 2000,
                    reward_amount: 300,
                    reward_token: 'USDT.z',
                    duration_days: 365,
                    required_referrals: 0,
                    base_hash_rate: 10.0,
                    is_active: true,
                    description: 'Enhanced passive income with 15% APY',
                    milestone_rewards: null,
                    annual_roi_percentage: 15.00
                },
                {
                    name: 'Gold Premium 18%',
                    package_type: 'premium',
                    price: 5000,
                    reward_amount: 900,
                    reward_token: 'USDT.z',
                    duration_days: 365,
                    required_referrals: 0,
                    base_hash_rate: 20.0,
                    is_active: true,
                    description: 'Premium passive income with 18% APY',
                    milestone_rewards: null,
                    annual_roi_percentage: 18.00
                },
                {
                    name: 'Platinum Premium 24%',
                    package_type: 'premium',
                    price: 10000,
                    reward_amount: 2400,
                    reward_token: 'USDT.z',
                    duration_days: 365,
                    required_referrals: 0,
                    base_hash_rate: 40.0,
                    is_active: true,
                    description: 'Ultimate passive income with 24% APY',
                    milestone_rewards: null,
                    annual_roi_percentage: 24.00
                }
            ];
            
            await db.MiningPackage.bulkCreate(packages);
            console.log(`✅ Created ${packages.length} mining packages\n`);
        }
        
        // Summary
        console.log('╔════════════════════════════════════════════════════════╗');
        console.log('║   ✅ DATABASE SEEDING COMPLETE                         ║');
        console.log('╚════════════════════════════════════════════════════════╝\n');
        
        console.log('📊 Summary:');
        const userCount = await db.User.count();
        const packageCount = await db.MiningPackage.count();
        const settingsCount = await SystemSetting.count();
        console.log(`   - Users: ${userCount}`);
        console.log(`   - Mining Packages: ${packageCount}`);
        console.log(`   - System Settings: ${settingsCount}`);
        console.log('\n✅ Database seeding completed successfully\n');
        
        await db.sequelize.close();
        process.exit(0);
    } catch (error) {
        console.error('\n❌ Seeding failed:', error.message);
        console.error(error);
        process.exit(1);
    }
}

// Run
seedAll();
