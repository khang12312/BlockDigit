const db = require('./backend/src/models/sequelize');

(async () => {
    try {
        console.log('Testing withdrawal query...\n');
        
        // Test connection
        await db.sequelize.authenticate();
        console.log('✅ Database connected\n');
        
        // Test WithdrawalRequest query
        const withdrawals = await db.WithdrawalRequest.findAll({
            where: { status: 'pending' },
            limit: 5
        });
        
        console.log(`Found ${withdrawals.length} pending withdrawals\n`);
        
        if (withdrawals.length > 0) {
            console.log('First withdrawal:');
            console.log(JSON.stringify(withdrawals[0].toJSON(), null, 2));
            
            // Test user fetch
            const user = await db.User.findByPk(withdrawals[0].user_id);
            console.log('\nUser data:');
            console.log(JSON.stringify(user?.toJSON(), null, 2));
        } else {
            console.log('No pending withdrawals found');
        }
        
        process.exit(0);
    } catch (error) {
        console.error('❌ Error:', error.message);
        console.error(error.stack);
        process.exit(1);
    }
})();
