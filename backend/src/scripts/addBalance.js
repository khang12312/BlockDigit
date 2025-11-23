/**
 * Add balance to test users
 */

require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const db = require('../models');

async function addBalance() {
    try {
        await db.sequelize.authenticate();
        console.log('✅ Database connected');

        // Find testuser1
        const user1 = await db.User.findOne({ where: { email: 'testuser1@blockdigit.com' } });
        const user3 = await db.User.findOne({ where: { email: 'testuser3@blockdigit.com' } });

        if (user1) {
            await user1.update({ balance: 100 });
            console.log('✅ Added 100 USDT to testuser1');
        }

        if (user3) {
            await user3.update({ balance: 50 });
            console.log('✅ Added 50 USDT to testuser3');
        }

    } catch (error) {
        console.error('Error:', error);
    } finally {
        await db.sequelize.close();
    }
}

addBalance();
