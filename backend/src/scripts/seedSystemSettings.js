/**
 * Seed System Settings
 * Creates default system settings for the platform
 */

const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });
const db = require('../models/sequelize');

const seedSystemSettings = async () => {
  try {
    console.log('\n🔧 Seeding System Settings...\n');
    
    // Connect to database
    await db.sequelize.authenticate();
    console.log('✅ Connected to SQL Server\n');

    // Sync database schema (don't use alter: true with SQL Server)
    console.log('📋 Syncing database schema...');
    await db.sequelize.sync({ force: false, alter: false });
    console.log('✅ Database schema synchronized\n');

    const { SystemSetting } = db;
    const { User } = db;

    // Get admin user for updated_by
    let admin;
    try {
        admin = await User.findOne({ where: { role: 'super_admin' } });
    } catch (error) {
        console.error('⚠️  Error finding admin user:', error.message);
        console.log('   Continuing without admin user...\n');
        admin = null;
    }
    const adminId = admin ? admin.id : null;

    // Default system settings
    const defaultSettings = [
      // Platform Settings
      {
        key: 'platform_name',
        value: 'Block Digit Wallet',
        type: 'string',
        category: 'platform',
        description: 'Platform name displayed to users'
      },
      {
        key: 'platform_email',
        value: 'support@blockdigit.com',
        type: 'string',
        category: 'platform',
        description: 'Platform support email address'
      },
      {
        key: 'maintenance_mode',
        value: 'false',
        type: 'boolean',
        category: 'platform',
        description: 'Enable/disable maintenance mode'
      },
      
      // Mining Settings
      {
        key: 'mining_enabled',
        value: 'true',
        type: 'boolean',
        category: 'mining',
        description: 'Enable/disable mining feature'
      },
      {
        key: 'mining_daily_payout_time',
        value: '00:00',
        type: 'string',
        category: 'mining',
        description: 'Daily payout time (HH:mm format)'
      },
      {
        key: 'mining_speed_update_interval',
        value: '3600',
        type: 'number',
        category: 'mining',
        description: 'Mining speed update interval in seconds'
      },
      
      // Staking Settings
      {
        key: 'staking_enabled',
        value: 'true',
        type: 'boolean',
        category: 'staking',
        description: 'Enable/disable staking feature'
      },
      {
        key: 'staking_reward_distribution_time',
        value: '00:00',
        type: 'string',
        category: 'staking',
        description: 'Daily staking reward distribution time (HH:mm format)'
      },
      
      // Withdrawal Settings
      {
        key: 'withdrawal_enabled',
        value: 'true',
        type: 'boolean',
        category: 'withdrawal',
        description: 'Enable/disable withdrawals'
      },
      {
        key: 'withdrawal_minimum_amount',
        value: '10',
        type: 'number',
        category: 'withdrawal',
        description: 'Minimum withdrawal amount in USDT'
      },
      {
        key: 'withdrawal_maximum_amount',
        value: '10000',
        type: 'number',
        category: 'withdrawal',
        description: 'Maximum withdrawal amount per day in USDT'
      },
      {
        key: 'withdrawal_processing_time',
        value: '24',
        type: 'number',
        category: 'withdrawal',
        description: 'Withdrawal processing time in hours'
      },
      
      // Deposit Settings
      {
        key: 'deposit_enabled',
        value: 'true',
        type: 'boolean',
        category: 'deposit',
        description: 'Enable/disable deposits'
      },
      {
        key: 'deposit_minimum_amount',
        value: '19',
        type: 'number',
        category: 'deposit',
        description: 'Minimum deposit amount in USD'
      },
      
      // Referral Settings
      {
        key: 'referral_enabled',
        value: 'true',
        type: 'boolean',
        category: 'referral',
        description: 'Enable/disable referral system'
      },
      {
        key: 'referral_reward_level1',
        value: '10',
        type: 'number',
        category: 'referral',
        description: 'Level 1 referral reward percentage'
      },
      {
        key: 'referral_reward_level2',
        value: '5',
        type: 'number',
        category: 'referral',
        description: 'Level 2 referral reward percentage'
      },
      {
        key: 'referral_reward_level3',
        value: '2',
        type: 'number',
        category: 'referral',
        description: 'Level 3 referral reward percentage'
      },
      
      // KYC Settings
      {
        key: 'kyc_required_for_withdrawal',
        value: 'true',
        type: 'boolean',
        category: 'kyc',
        description: 'Require KYC verification for withdrawals'
      },
      {
        key: 'kyc_required_for_mining',
        value: 'false',
        type: 'boolean',
        category: 'kyc',
        description: 'Require KYC verification for mining'
      },
      
      // Security Settings
      {
        key: 'max_login_attempts',
        value: '5',
        type: 'number',
        category: 'security',
        description: 'Maximum failed login attempts before account lock'
      },
      {
        key: 'account_lockout_duration',
        value: '7200',
        type: 'number',
        category: 'security',
        description: 'Account lockout duration in seconds (2 hours)'
      },
      {
        key: 'session_timeout',
        value: '86400',
        type: 'number',
        category: 'security',
        description: 'Session timeout in seconds (24 hours)'
      },
      
      // Conversion Rate Settings
      {
        key: 'default_usdt_rate',
        value: '1.0',
        type: 'number',
        category: 'conversion',
        description: 'Default USDT conversion rate'
      },
      {
        key: 'auto_update_rates',
        value: 'true',
        type: 'boolean',
        category: 'conversion',
        description: 'Automatically update conversion rates'
      }
    ];

    let createdCount = 0;
    let updatedCount = 0;

    for (const setting of defaultSettings) {
      const [systemSetting, created] = await SystemSetting.findOrCreate({
        where: { setting_key: setting.key },
        defaults: {
          setting_key: setting.key,
          setting_value: setting.value,
          setting_type: setting.type,
          category: setting.category,
          description: setting.description,
          is_encrypted: false,
          updated_by: adminId
        }
      });

      if (created) {
        createdCount++;
        console.log(`   ✅ Created: ${setting.key}`);
      } else {
        // Update existing setting if value changed
        if (systemSetting.setting_value !== setting.value) {
          systemSetting.setting_value = setting.value;
          systemSetting.setting_type = setting.type;
          systemSetting.category = setting.category;
          systemSetting.description = setting.description;
          systemSetting.updated_by = adminId;
          await systemSetting.save();
          updatedCount++;
          console.log(`   🔄 Updated: ${setting.key}`);
        } else {
          console.log(`   ⏭️  Skipped: ${setting.key} (already exists)`);
        }
      }
    }

    console.log('\n╔════════════════════════════════════════════════════════╗');
    console.log('║   ✅ SYSTEM SETTINGS SEEDING COMPLETE                  ║');
    console.log('╚════════════════════════════════════════════════════════╝\n');
    console.log(`📊 Summary:`);
    console.log(`   - Created: ${createdCount} settings`);
    console.log(`   - Updated: ${updatedCount} settings`);
    console.log(`   - Total: ${defaultSettings.length} settings\n`);

    await db.sequelize.close();
    process.exit(0);

  } catch (error) {
    console.error('❌ Error seeding system settings:', error);
    process.exit(1);
  }
};

// Run
seedSystemSettings();

