/**
 * Create a $1 Test Mining Package
 * Creates a simple test package for testing the purchase flow
 */

require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const db = require('../models/sequelize');
const { MiningPackage } = db;

async function createTestPackage() {
  try {
    console.log('📦 Creating $1 Test Mining Package...\n');

    // Check if $1 package already exists
    const existingPackage = await MiningPackage.findOne({
      where: {
        price: { [db.Sequelize.Op.between]: [0.5, 1.5] },
        is_active: 1
      }
    });

    if (existingPackage) {
      console.log(`✅ $1 test package already exists:`);
      console.log(`   - ID: ${existingPackage.id}`);
      console.log(`   - Name: ${existingPackage.name}`);
      console.log(`   - Price: $${existingPackage.price}`);
      console.log(`   - Active: ${existingPackage.is_active ? 'Yes' : 'No'}\n`);
      
      if (!existingPackage.is_active) {
        console.log('💡 Activating the package...');
        await existingPackage.update({ is_active: 1 });
        console.log('✅ Package activated!\n');
      }
      
      await db.sequelize.close();
      return;
    }

    // Create new $1 test package
    const testPackage = await MiningPackage.create({
      name: '$1 Test Package',
      description: 'Test package for development and testing purposes',
      price: 1.00,
      package_type: 'regular',
      type: 'regular',
      is_active: 1,
      hash_rate: 100, // Base hash rate
      duration_days: 30, // 30 days
      daily_reward: 0.01, // Small daily reward for testing
      reward_amount: 0.30, // Total reward over 30 days
      required_referrals: 0, // No referral requirement for test
      base_hash_rate: 100,
      annual_roi_percentage: null, // Not a premium package
      minimum_deposit: 1.00,
      requires_kyc: 0,
      single_plan_limit: 0 // Allow multiple test packages
    });

    console.log('✅ $1 Test Package created successfully!');
    console.log(`   - ID: ${testPackage.id}`);
    console.log(`   - Name: ${testPackage.name}`);
    console.log(`   - Price: $${testPackage.price}`);
    console.log(`   - Duration: ${testPackage.duration_days} days`);
    console.log(`   - Hash Rate: ${testPackage.hash_rate}`);
    console.log(`   - Daily Reward: $${testPackage.daily_reward}`);
    console.log(`   - Total Reward: $${testPackage.reward_amount}\n`);

    await db.sequelize.close();
    console.log('✅ Test package ready for use!\n');
    console.log('💡 You can now run: npm run test:purchase');

  } catch (error) {
    console.error('❌ Error creating test package:', error.message);
    console.error('Stack:', error.stack);
    await db.sequelize.close();
    process.exit(1);
  }
}

// Run the script
createTestPackage();

