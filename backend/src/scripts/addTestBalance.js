/**
 * Add Test Balance to User
 * Adds balance to the first active user for testing
 */

require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const db = require('../models/sequelize');
const { User } = db;

async function addTestBalance() {
  try {
    console.log('💰 Adding test balance to user...\n');

    // Find first active user
    const user = await User.findOne({
      where: { is_active: 1 },
      order: [['id', 'ASC']]
    });

    if (!user) {
      console.error('❌ No active user found');
      return;
    }

    console.log(`✅ Found user: ID ${user.id}, Username: "${user.username}", Email: "${user.email}"`);
    console.log(`   Current balance: $${user.balance || 0}\n`);

    // Add $10 balance for testing
    const newBalance = parseFloat(user.balance || 0) + 10;
    await user.update({ balance: newBalance });
    await user.reload();

    console.log(`✅ Balance updated successfully!`);
    console.log(`   New balance: $${user.balance}\n`);
    console.log('💡 You can now test the purchase flow!');

    await db.sequelize.close();
  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error('Stack:', error.stack);
    await db.sequelize.close();
    process.exit(1);
  }
}

addTestBalance();

