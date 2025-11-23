/**
 * Clear User Wallets
 */

require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const db = require('../models');

async function clearWallets() {
    try {
        await db.sequelize.authenticate();
        console.log('✅ Database connected');

        await db.UserWallet.destroy({ where: {} });
        console.log('✅ All user wallets cleared');

        await db.WalletAddress.destroy({ where: { token_type: 'native' } });
        console.log('✅ All wallet addresses cleared');

    } catch (error) {
        console.error('Error:', error);
    } finally {
        await db.sequelize.close();
    }
}

clearWallets();
