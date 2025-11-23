/**
 * Create user_wallets table if it doesn't exist
 * Run: node src/scripts/createUserWalletsTable.js
 */

const db = require('../models');
const { sequelize } = db;

async function createUserWalletsTable() {
    try {
        console.log('🔍 Checking user_wallets table...');
        
        // Check if table exists
        const [results] = await sequelize.query(`
            SELECT TABLE_NAME 
            FROM INFORMATION_SCHEMA.TABLES 
            WHERE TABLE_NAME = 'user_wallets'
        `);
        
        if (results.length > 0) {
            console.log('✅ user_wallets table already exists');
            return;
        }
        
        console.log('📦 Creating user_wallets table...');
        
        // Create table
        await sequelize.query(`
            CREATE TABLE [user_wallets] (
                [id] INT IDENTITY(1,1) PRIMARY KEY,
                [user_id] INT NOT NULL,
                [network] NVARCHAR(50) NOT NULL DEFAULT 'ethereum',
                [address] NVARCHAR(255) NOT NULL,
                [encrypted_private_key] NTEXT NOT NULL,
                [is_primary] BIT NOT NULL DEFAULT 1,
                [created_at] DATETIME2 NOT NULL DEFAULT GETDATE(),
                [updated_at] DATETIME2 NOT NULL DEFAULT GETDATE(),
                CONSTRAINT [FK_user_wallets_users] FOREIGN KEY ([user_id]) REFERENCES [users]([id]) ON DELETE CASCADE,
                CONSTRAINT [UQ_user_wallets_address] UNIQUE ([address]),
                CONSTRAINT [UQ_user_wallets_user_network] UNIQUE ([user_id], [network])
            )
        `);
        
        // Create indexes
        await sequelize.query(`
            CREATE INDEX [IX_user_wallets_user_id] ON [user_wallets]([user_id])
        `);
        
        await sequelize.query(`
            CREATE INDEX [IX_user_wallets_network] ON [user_wallets]([network])
        `);
        
        console.log('✅ user_wallets table created successfully');
        
    } catch (error) {
        console.error('❌ Error creating user_wallets table:', error.message);
        if (error.original) {
            console.error('   SQL Error:', error.original.message);
        }
        throw error;
    }
}

// Run if called directly
if (require.main === module) {
    createUserWalletsTable()
        .then(() => {
            console.log('✅ Script completed');
            process.exit(0);
        })
        .catch((error) => {
            console.error('❌ Script failed:', error);
            process.exit(1);
        });
}

module.exports = createUserWalletsTable;

