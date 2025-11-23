/**
 * Test Models
 */

require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const db = require('../models/sequelize');

async function testModels() {
    try {
        await db.sequelize.authenticate();
        console.log('✅ Database connected');

        console.log('Available models:');
        Object.keys(db).forEach(key => {
            if (key !== 'sequelize' && key !== 'Sequelize') {
                console.log(`  - ${key}: ${typeof db[key]}`);
            }
        });

        console.log('\nUserWallet model details:');
        if (db.UserWallet) {
            console.log('  - Available: true');
            console.log('  - Type:', typeof db.UserWallet);
            console.log('  - Methods:', Object.getOwnPropertyNames(db.UserWallet).slice(0, 5));
        } else {
            console.log('  - Available: false');
        }

    } catch (error) {
        console.error('Error:', error);
    } finally {
        await db.sequelize.close();
    }
}

testModels();
