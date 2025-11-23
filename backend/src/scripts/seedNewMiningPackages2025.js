const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });
const db = require('../models/sequelize');

/**
 * Seed New Mining Packages 2025
 * Implements the new ROI plan with milestone-based rewards
 */

const seedNewMiningPackages2025 = async () => {
  try {
    // Connect to SQL Server
    console.log('🔍 Connecting to SQL Server...');
    await db.sequelize.authenticate();
    console.log('✅ Connected to SQL Server');

    // Clear existing packages (without truncate due to foreign keys)
    await db.MiningPackage.destroy({ where: {} });
    console.log('🗑️  Cleared existing mining packages');

    // ==========================================
    // STANDARD PACKAGES (Milestone-based)
    // ==========================================
    const standardPackages = [
      {
        name: 'Package 1 - 50 USDT',
        price: 50,
        reward_amount: 500, // Total return
        reward_token: 'USDT.z',
        duration_days: 365,
        required_referrals: 6,
        base_hash_rate: 1.0,
        package_type: 'standard',
        milestone_rewards: JSON.stringify({
          "6": 100,    // 6 Complete = 100 USDT
          "36": 150,   // 36 Complete = 150 USDT
          "216": 250   // 216 Complete = 250 USDT
          // Total: 500 USDT
        }),
        description: 'Standard Package 1: 50 USDT investment. Complete milestones at 6, 36, and 216 referrals to unlock total return of 500 USDT.z',
        is_active: true
      },
      {
        name: 'Package 2 - 100 USDT',
        price: 100,
        reward_amount: 1000, // Total return
        reward_token: 'USDT.z',
        duration_days: 365,
        required_referrals: 6,
        base_hash_rate: 2.0,
        package_type: 'standard',
        milestone_rewards: JSON.stringify({
          "6": 200,    // 6 Complete = 200 USDT
          "36": 300,   // 36 Complete = 300 USDT
          "216": 500   // 216 Complete = 500 USDT
          // Total: 1,000 USDT
        }),
        description: 'Standard Package 2: 100 USDT investment. Complete milestones at 6, 36, and 216 referrals to unlock total return of 1,000 USDT.z',
        is_active: true
      },
      {
        name: 'Package 3 - 500 USDT',
        price: 500,
        reward_amount: 6000, // Total return
        reward_token: 'USDT.z',
        duration_days: 365,
        required_referrals: 6,
        base_hash_rate: 5.0,
        package_type: 'standard',
        milestone_rewards: JSON.stringify({
          "6": 1000,   // 6 Complete = 1,000 USDT
          "36": 2000,  // 36 Complete = 2,000 USDT
          "216": 3000  // 216 Complete = 3,000 USDT
          // Total: 6,000 USDT
        }),
        description: 'Standard Package 3: 500 USDT investment. Complete milestones at 6, 36, and 216 referrals to unlock total return of 6,000 USDT.z',
        is_active: true
      }
    ];

    // ==========================================
    // VVIP PACKAGE (4 Milestones)
    // ==========================================
    const vvipPackage = [
      {
        name: 'VVIP Package - 1,300 USDT',
        price: 1300,
        reward_amount: 15000, // Total return
        reward_token: 'USDT.z',
        duration_days: 365,
        required_referrals: 6,
        base_hash_rate: 10.0,
        package_type: 'vvip',
        milestone_rewards: JSON.stringify({
          "6": 2600,   // 6 Complete = 2,600 USDT
          "36": 3400,  // 36 Complete = 3,400 USDT
          "216": 4000, // 216 Complete = 4,000 USDT
          "1296": 5000 // 1,296 Complete = 5,000 USDT
          // Total: 15,000 USDT
        }),
        description: 'VVIP Package: 1,300 USDT investment. Complete milestones at 6, 36, 216, and 1,296 referrals to unlock total return of 15,000 USDT.z',
        is_active: true
      }
    ];

    // ==========================================
    // PREMIUM MINING PACKAGES (Annual ROI)
    // ==========================================
    const premiumPackages = [
      {
        name: 'Premium Mining - 1,000 USDT (6% ROI)',
        price: 1000,
        reward_amount: 60, // 6% of 1000 = 60 USDT per year
        reward_token: 'USDT.z',
        duration_days: 365,
        required_referrals: 0, // No referral requirement for premium
        base_hash_rate: 5.0,
        package_type: 'premium',
        annual_roi_percentage: 6.0,
        milestone_rewards: null, // Premium packages don't use milestones
        description: 'Premium Mining: 1,000 USDT investment with 6% annual ROI. Monthly payouts by admin. No referral requirements.',
        is_active: true
      },
      {
        name: 'Premium Mining - 2,000 USDT (8% ROI)',
        price: 2000,
        reward_amount: 160, // 8% of 2000 = 160 USDT per year
        reward_token: 'USDT.z',
        duration_days: 365,
        required_referrals: 0,
        base_hash_rate: 8.0,
        package_type: 'premium',
        annual_roi_percentage: 8.0,
        milestone_rewards: null,
        description: 'Premium Mining: 2,000 USDT investment with 8% annual ROI. Monthly payouts by admin. No referral requirements.',
        is_active: true
      },
      {
        name: 'Premium Mining - 5,000 USDT (10% ROI)',
        price: 5000,
        reward_amount: 500, // 10% of 5000 = 500 USDT per year
        reward_token: 'USDT.z',
        duration_days: 365,
        required_referrals: 0,
        base_hash_rate: 12.0,
        package_type: 'premium',
        annual_roi_percentage: 10.0,
        milestone_rewards: null,
        description: 'Premium Mining: 5,000 USDT investment with 10% annual ROI. Monthly payouts by admin. No referral requirements.',
        is_active: true
      },
      {
        name: 'Premium Mining - 10,000 USDT (15% ROI)',
        price: 10000,
        reward_amount: 1500, // 15% of 10000 = 1,500 USDT per year
        reward_token: 'USDT.z',
        duration_days: 365,
        required_referrals: 0,
        base_hash_rate: 20.0,
        package_type: 'premium',
        annual_roi_percentage: 15.0,
        milestone_rewards: null,
        description: 'Premium Mining: 10,000 USDT investment with 15% annual ROI. Monthly payouts by admin. No referral requirements.',
        is_active: true
      }
    ];

    // Insert all packages
    const allPackages = [...standardPackages, ...vvipPackage, ...premiumPackages];
    const inserted = await db.MiningPackage.bulkCreate(allPackages);

    console.log('\n✅ Successfully seeded new mining packages (2025):');
    console.log('\n💎 STANDARD PACKAGES (Milestone-based):');
    standardPackages.forEach((pkg, idx) => {
      const insertedPkg = inserted[idx];
      const milestones = JSON.parse(pkg.milestone_rewards);
      console.log(`   ${idx + 1}️⃣ ${insertedPkg.name}`);
      console.log(`      Price: ${pkg.price} USDT`);
      console.log(`      Total Return: ${pkg.reward_amount} USDT.z`);
      Object.entries(milestones).forEach(([level, amount]) => {
        console.log(`      • ${level} Complete = ${amount} USDT`);
      });
      console.log('');
    });

    console.log('💠 VVIP PACKAGE:');
    const vvip = inserted[standardPackages.length];
    const vvipMilestones = JSON.parse(vvipPackage[0].milestone_rewards);
    console.log(`   • ${vvip.name}`);
    console.log(`      Price: ${vvipPackage[0].price} USDT`);
    console.log(`      Total Return: ${vvipPackage[0].reward_amount} USDT.z`);
    Object.entries(vvipMilestones).forEach(([level, amount]) => {
      console.log(`      • ${level} Complete = ${amount} USDT`);
    });
    console.log('');

    console.log('🌟 PREMIUM MINING (Annual ROI):');
    premiumPackages.forEach((pkg, idx) => {
      const insertedPkg = inserted[standardPackages.length + vvipPackage.length + idx];
      console.log(`   • ${insertedPkg.name}`);
      console.log(`      Price: ${pkg.price} USDT`);
      console.log(`      Annual ROI: ${pkg.annual_roi_percentage}%`);
      console.log(`      Annual Reward: ${pkg.reward_amount} USDT.z`);
      console.log(`      Monthly Payout: ${(pkg.reward_amount / 12).toFixed(2)} USDT.z`);
      console.log('');
    });

    console.log(`\n🎉 Total packages created: ${inserted.length}`);
    console.log('   - Standard packages: 3');
    console.log('   - VVIP package: 1');
    console.log('   - Premium packages: 4');
    console.log('\n📆 All profits are credited in USDT.z');
    console.log('💰 Monthly payouts by Admin');

    await db.sequelize.close();
    console.log('\n✅ Database connection closed');
    process.exit(0);

  } catch (error) {
    console.error('❌ Error seeding mining packages:', error);
    process.exit(1);
  }
};

// Run the seed function
seedNewMiningPackages2025();

