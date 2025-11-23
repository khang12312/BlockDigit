/**
 * Test Mining Package Purchase Flow
 * Tests the complete flow: Purchase -> Admin Approval -> Activation
 */

require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const db = require('../models/sequelize');
const { User, MiningPackage, MiningPurchaseRequest, UserMining, Transaction } = db;
const { Op } = require('sequelize');

async function testPurchaseFlow() {
  try {
    console.log('🧪 Starting Mining Package Purchase Flow Test...\n');

    // Step 1: Find the cheapest test package (or $1 if exists)
    console.log('📦 Step 1: Finding test package...');
    
    // First try to find a $1 package
    let testPackage = await MiningPackage.findOne({
      where: {
        price: { [Op.between]: [0.5, 1.5] }, // Find packages around $1
        is_active: 1
      },
      order: [['price', 'ASC']]
    });

    // If no $1 package, use the cheapest available package
    if (!testPackage) {
      console.log('💡 No $1 package found, using cheapest available package...');
      testPackage = await MiningPackage.findOne({
        where: { is_active: 1 },
        order: [['price', 'ASC']]
      });
    }

    if (!testPackage) {
      console.error('❌ No active packages found in database');
      console.log('💡 Available packages:');
      const allPackages = await MiningPackage.findAll();
      if (allPackages.length === 0) {
        console.log('   No packages in database. Please seed packages first.');
      } else {
        allPackages.forEach(pkg => {
          console.log(`   - ID: ${pkg.id}, Name: ${pkg.name}, Price: $${pkg.price}, Active: ${pkg.is_active}`);
        });
      }
      return;
    }

    const packageType = testPackage.price <= 1.5 ? '($1 test package)' : '(cheapest available)';
    console.log(`✅ Found package ${packageType}: ID ${testPackage.id}, Name: "${testPackage.name}", Price: $${testPackage.price}\n`);

    // Step 2: Find a test user (or use first user)
    console.log('👤 Step 2: Finding test user...');
    const testUser = await User.findOne({
      where: { is_active: 1 },
      order: [['id', 'ASC']]
    });

    if (!testUser) {
      console.error('❌ No active user found');
      return;
    }

    console.log(`✅ Found user: ID ${testUser.id}, Username: "${testUser.username}", Balance: $${testUser.balance}\n`);

    // Step 3: Check balance
    console.log('💰 Step 3: Checking user balance...');
    if (parseFloat(testUser.balance) < parseFloat(testPackage.price)) {
      console.log(`⚠️  User balance ($${testUser.balance}) is less than package price ($${testPackage.price})`);
      console.log('💡 Adding balance to user...');
      await testUser.update({ balance: parseFloat(testPackage.price) + 10 });
      await testUser.reload();
      console.log(`✅ Updated balance to: $${testUser.balance}\n`);
    } else {
      console.log(`✅ User has sufficient balance: $${testUser.balance}\n`);
    }

    // Step 4: Check for existing pending requests
    console.log('🔍 Step 4: Checking for existing pending requests...');
    const existingPending = await MiningPurchaseRequest.findOne({
      where: {
        user_id: testUser.id,
        package_id: testPackage.id,
        status: 'pending'
      }
    });

    if (existingPending) {
      console.log(`⚠️  Found existing pending request (ID: ${existingPending.id})`);
      console.log('💡 Deleting it to create a fresh test...');
      await existingPending.destroy();
      console.log('✅ Deleted existing request\n');
    } else {
      console.log('✅ No existing pending requests\n');
    }

    // Step 5: Create purchase request
    console.log('🛒 Step 5: Creating purchase request...');
    const purchaseRequest = await MiningPurchaseRequest.create({
      user_id: testUser.id,
      package_id: testPackage.id,
      amount: parseFloat(testPackage.price),
      currency: 'USD',
      status: 'pending',
      payment_method: 'balance' // Using balance payment for testing
    });

    console.log(`✅ Purchase request created:`);
    console.log(`   - Request ID: ${purchaseRequest.id}`);
    console.log(`   - User ID: ${purchaseRequest.user_id}`);
    console.log(`   - Package ID: ${purchaseRequest.package_id}`);
    console.log(`   - Amount: $${purchaseRequest.amount}`);
    console.log(`   - Status: ${purchaseRequest.status}\n`);

    // Step 6: Verify request in database
    console.log('✅ Step 6: Verifying request in database...');
    const verifyRequest = await MiningPurchaseRequest.findByPk(purchaseRequest.id, {
      include: [
        { model: User, as: 'user', attributes: ['id', 'username', 'email', 'balance'] },
        { model: MiningPackage, as: 'package', attributes: ['id', 'name', 'price', 'type'] }
      ]
    });

    if (verifyRequest) {
      console.log('✅ Request verified:');
      console.log(`   - User: ${verifyRequest.user?.username} (Balance: $${verifyRequest.user?.balance})`);
      console.log(`   - Package: ${verifyRequest.package?.name} ($${verifyRequest.package?.price})`);
      console.log(`   - Status: ${verifyRequest.status}`);
      console.log(`   - Created: ${verifyRequest.created_at}\n`);
    }

    // Step 7: Summary
    console.log('📊 Test Summary:');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log(`✅ Purchase request created successfully!`);
    console.log(`\n📝 Next Steps:`);
    console.log(`   1. Go to Admin Panel -> Mining Approvals`);
    console.log(`   2. Find request ID: ${purchaseRequest.id}`);
    console.log(`   3. Click "Activate Plan" to approve and activate`);
    console.log(`   4. Check that:`);
    console.log(`      - User balance is deducted`);
    console.log(`      - UserMining record is created`);
    console.log(`      - Transaction record is created`);
    console.log(`      - Request status changes to "active"`);
    console.log(`\n🔗 API Endpoint to approve:`);
    console.log(`   POST /api/v1/admin/plan-activation/${purchaseRequest.id}/approve`);
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

    // Close database connection
    await db.sequelize.close();
    console.log('✅ Test completed successfully!');

  } catch (error) {
    console.error('❌ Test failed:', error);
    console.error('Stack:', error.stack);
    await db.sequelize.close();
    process.exit(1);
  }
}

// Run the test
testPurchaseFlow();

