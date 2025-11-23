const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });
const db = require('../models/sequelize');

/**
 * Seed Mining Packages
 * Creates all Regular and Premium mining packages in the database
 */

const seedMiningPackages = async () => {
  try {
    // Connect to SQL Server
    console.log('🔍 Connecting to SQL Server...');
    await db.sequelize.authenticate();
    console.log('✅ Connected to SQL Server');

    // Run migration to add missing columns if needed
    console.log('📋 Checking for missing columns...');
    const queryInterface = db.sequelize.getQueryInterface();
    const { DataTypes } = require('sequelize');
    
    try {
        const tableDescription = await queryInterface.describeTable('mining_packages');
        const existingColumns = Object.keys(tableDescription);
        
        // Add package_type if missing
        if (!existingColumns.includes('package_type')) {
            console.log('➕ Adding package_type column...');
            await queryInterface.addColumn('mining_packages', 'package_type', {
                type: DataTypes.STRING(50),
                allowNull: false,
                defaultValue: 'standard'
            });
            console.log('✅ Added package_type\n');
        }
        
        // Add milestone_rewards if missing
        if (!existingColumns.includes('milestone_rewards')) {
            console.log('➕ Adding milestone_rewards column...');
            await queryInterface.addColumn('mining_packages', 'milestone_rewards', {
                type: DataTypes.TEXT,
                allowNull: true
            });
            console.log('✅ Added milestone_rewards\n');
        }
        
        // Add annual_roi_percentage if missing
        if (!existingColumns.includes('annual_roi_percentage')) {
            console.log('➕ Adding annual_roi_percentage column...');
            await queryInterface.addColumn('mining_packages', 'annual_roi_percentage', {
                type: DataTypes.DECIMAL(5, 2),
                allowNull: true
            });
            console.log('✅ Added annual_roi_percentage\n');
        }
        
        console.log('✅ All required columns exist\n');
    } catch (error) {
        console.error('⚠️  Error checking/adding columns:', error.message);
        // Continue anyway - columns might already exist
    }

    // Clear existing packages (without truncate due to foreign keys)
    await db.MiningPackage.destroy({ where: {} });
    console.log('🗑️  Cleared existing mining packages');

    // ==========================================
    // MINING PACKAGES
    // ==========================================
    const regularPackages = [
      {
        name: '$50 Starter Package',
        price: 50,
        reward_amount: 500,
        reward_token: 'USDT.z',
        duration_days: 365,
        required_referrals: 6,
        base_hash_rate: 1.0,
        description: 'Entry-level mining package with 500 USDT.z total rewards. Complete 3 levels of referrals (6→36→216) to unlock maximum rewards.',
        is_active: true,
        package_type: 'standard',
        milestone_rewards: JSON.stringify({ "6": 100, "36": 150, "216": 250 }),
        annual_roi_percentage: null
      },
      {
        name: '$100 Growth Package',
        price: 100,
        reward_amount: 1000,
        reward_token: 'USDT.z',
        duration_days: 365,
        required_referrals: 6,
        base_hash_rate: 2.0,
        description: 'Mid-tier mining package with 1,000 USDT.z total rewards. Complete 3 levels of referrals (6→36→216) to unlock maximum rewards.',
        is_active: true,
        package_type: 'standard',
        milestone_rewards: JSON.stringify({ "6": 200, "36": 300, "216": 500 }),
        annual_roi_percentage: null
      },
      {
        name: '$200 Advanced Package',
        price: 200,
        reward_amount: 2500,
        reward_token: 'USDT.z',
        duration_days: 365,
        required_referrals: 6,
        base_hash_rate: 4.0,
        description: 'Advanced mining package with 2,500 USDT.z total rewards. Complete 3 levels of referrals (6→36→216) to unlock maximum rewards.',
        is_active: true,
        package_type: 'standard',
        milestone_rewards: JSON.stringify({ "6": 500, "36": 750, "216": 1250 }),
        annual_roi_percentage: null
      },
      {
        name: '$350 Professional Package',
        price: 350,
        reward_amount: 5000,
        reward_token: 'USDT.z',
        duration_days: 365,
        required_referrals: 6,
        base_hash_rate: 7.0,
        description: 'Professional mining package with 5,000 USDT.z total rewards. Complete 3 levels of referrals (6→36→216) to unlock maximum rewards.',
        is_active: true,
        package_type: 'standard',
        milestone_rewards: JSON.stringify({ "6": 1000, "36": 1500, "216": 2500 }),
        annual_roi_percentage: null
      },
      {
        name: '$500 Pro Package',
        price: 500,
        reward_amount: 8000,
        reward_token: 'USDT.z',
        duration_days: 365,
        required_referrals: 6,
        base_hash_rate: 10.0,
        description: 'Premium mining package with 8,000 USDT.z total rewards. Complete 3 levels of referrals (6→36→216) to unlock maximum rewards.',
        is_active: true,
        package_type: 'standard',
        milestone_rewards: JSON.stringify({ "6": 1600, "36": 2400, "216": 4000 }),
        annual_roi_percentage: null
      }
    ];

    // Premium packages
    const premiumPackages = [
      {
        name: 'Basic Premium 12%',
        price: 1000,
        reward_amount: 120,
        reward_token: 'USDT.z',
        duration_days: 365,
        required_referrals: 0,
        base_hash_rate: 5.0,
        description: 'Passive monthly income with 12% annual return. No referral requirements.',
        is_active: true,
        package_type: 'premium',
        milestone_rewards: null,
        annual_roi_percentage: 12.00
      },
      {
        name: 'Silver Premium 15%',
        price: 2000,
        reward_amount: 300,
        reward_token: 'USDT.z',
        duration_days: 365,
        required_referrals: 0,
        base_hash_rate: 10.0,
        description: 'Enhanced passive income with 15% annual return. No referral requirements.',
        is_active: true,
        package_type: 'premium',
        milestone_rewards: null,
        annual_roi_percentage: 15.00
      },
      {
        name: 'Gold Premium 18%',
        price: 5000,
        reward_amount: 900,
        reward_token: 'USDT.z',
        duration_days: 365,
        required_referrals: 0,
        base_hash_rate: 20.0,
        description: 'High-tier passive income with 18% annual return. No referral requirements.',
        is_active: true,
        package_type: 'premium',
        milestone_rewards: null,
        annual_roi_percentage: 18.00
      },
      {
        name: 'Platinum Premium 24%',
        price: 10000,
        reward_amount: 2400,
        reward_token: 'USDT.z',
        duration_days: 365,
        required_referrals: 0,
        base_hash_rate: 40.0,
        description: 'Elite passive income with 24% annual return. No referral requirements.',
        is_active: true,
        package_type: 'premium',
        milestone_rewards: null,
        annual_roi_percentage: 24.00
      }
    ];

    // Insert all packages
    const allPackages = [...regularPackages, ...premiumPackages];
    const inserted = await db.MiningPackage.bulkCreate(allPackages);

    console.log('\n✅ Successfully seeded mining packages:');
    console.log('\n📦 REGULAR PACKAGES (3-Level System):');
    inserted.slice(0, 5).forEach(pkg => {
      console.log(`   • ${pkg.name}`);
      console.log(`     Price: $${pkg.price}`);
      console.log(`     Total Reward: ${pkg.reward_amount} ${pkg.reward_token}`);
      console.log(`     Duration: ${pkg.duration_days} days`);
      console.log(`     Required Referrals: ${pkg.required_referrals}\n`);
    });

    console.log('💎 PREMIUM PACKAGES (Monthly Passive Income):');
    inserted.slice(5).forEach(pkg => {
      console.log(`   • ${pkg.name}`);
      console.log(`     Price: $${pkg.price}`);
      console.log(`     Annual Reward: ${pkg.reward_amount} ${pkg.reward_token}`);
      console.log(`     Duration: ${pkg.duration_days} days`);
      console.log(`     No Referrals Required\n`);
    });

    console.log(`\n🎉 Total packages created: ${inserted.length}`);
    console.log('   - Regular packages: 5');
    console.log('   - Premium packages: 4');

    await db.sequelize.close();
    console.log('\n✅ Database connection closed');
    process.exit(0);

  } catch (error) {
    console.error('❌ Error seeding mining packages:', error);
    process.exit(1);
  }
};

// Run the seed function
seedMiningPackages();
