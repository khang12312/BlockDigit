/**
 * Test Admin Login
 * Verifies admin user exists and tests login
 */

require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const bcrypt = require('bcryptjs');
const db = require('../models/sequelize');

async function testAdminLogin() {
    console.log('\n╔════════════════════════════════════════════════════════╗');
    console.log('║   🔍 TESTING ADMIN LOGIN                               ║');
    console.log('╚════════════════════════════════════════════════════════╝\n');
    
    try {
        // Connect to database
        console.log('1️⃣ Connecting to database...');
        await db.sequelize.authenticate();
        console.log('✅ Connected to database\n');
        
        const adminEmail = 'admin@blockdigit.com';
        const adminPassword = 'Admin123!';
        
        // Try to find admin user
        console.log('2️⃣ Looking for admin user...');
        let admin;
        
        try {
            admin = await db.User.findOne({ 
                where: { email: adminEmail },
                attributes: ['id', 'email', 'username', 'role', 'is_active', 'email_verified', 'password_hash']
            });
        } catch (queryError) {
            console.log('⚠️  Sequelize query failed, trying raw SQL...');
            const [results] = await db.sequelize.query(
                `SELECT id, email, username, role, is_active, email_verified, password_hash 
                 FROM users 
                 WHERE email = :email`,
                {
                    replacements: { email: adminEmail },
                    type: db.Sequelize.QueryTypes.SELECT
                }
            );
            admin = results || null;
        }
        
        if (!admin) {
            console.log('❌ Admin user NOT found in database!');
            console.log('   Please run: npm run db:seed:admin\n');
            await db.sequelize.close();
            return;
        }
        
        console.log('✅ Admin user found!');
        console.log(`   ID: ${admin.id}`);
        console.log(`   Email: ${admin.email}`);
        console.log(`   Username: ${admin.username || 'N/A'}`);
        console.log(`   Role: ${admin.role || 'N/A'}`);
        console.log(`   Active: ${admin.is_active || false}`);
        console.log(`   Email Verified: ${admin.email_verified || false}`);
        console.log(`   Has Password Hash: ${!!admin.password_hash}\n`);
        
        // Check admin role
        console.log('3️⃣ Checking admin role...');
        const adminRoles = ['super_admin', 'payout_admin', 'report_admin', 'notification_admin', 'admin'];
        if (!adminRoles.includes(admin.role)) {
            console.log(`❌ User role is "${admin.role}" but should be one of: ${adminRoles.join(', ')}`);
            console.log('   Updating role to super_admin...\n');
            
            try {
                await db.sequelize.query(
                    `UPDATE users SET role = 'super_admin', updated_at = GETDATE() WHERE email = :email`,
                    {
                        replacements: { email: adminEmail },
                        type: db.Sequelize.QueryTypes.UPDATE
                    }
                );
                admin.role = 'super_admin';
                console.log('✅ Role updated successfully!\n');
            } catch (updateError) {
                console.log('❌ Failed to update role:', updateError.message);
            }
        } else {
            console.log(`✅ Role "${admin.role}" is valid admin role\n`);
        }
        
        // Test password
        console.log('4️⃣ Testing password...');
        if (!admin.password_hash) {
            console.log('❌ Password hash is missing!');
            console.log('   Setting new password...\n');
            const hashedPassword = await bcrypt.hash(adminPassword, 12);
            await db.sequelize.query(
                `UPDATE users SET password_hash = :password_hash, updated_at = GETDATE() WHERE email = :email`,
                {
                    replacements: { password_hash: hashedPassword, email: adminEmail },
                    type: db.Sequelize.QueryTypes.UPDATE
                }
            );
            admin.password_hash = hashedPassword;
            console.log('✅ Password set successfully!\n');
        } else {
            const isPasswordValid = await bcrypt.compare(adminPassword, admin.password_hash);
            if (isPasswordValid) {
                console.log('✅ Password is correct!\n');
            } else {
                console.log('❌ Password does NOT match!');
                console.log('   Resetting password...\n');
                const hashedPassword = await bcrypt.hash(adminPassword, 12);
                await db.sequelize.query(
                    `UPDATE users SET password_hash = :password_hash, updated_at = GETDATE() WHERE email = :email`,
                    {
                        replacements: { password_hash: hashedPassword, email: adminEmail },
                        type: db.Sequelize.QueryTypes.UPDATE
                    }
                );
                console.log('✅ Password reset successfully!\n');
            }
        }
        
        // Ensure user is active
        console.log('5️⃣ Checking user status...');
        if (!admin.is_active) {
            console.log('⚠️  User is not active, activating...\n');
            await db.sequelize.query(
                `UPDATE users SET is_active = 1, email_verified = 1, updated_at = GETDATE() WHERE email = :email`,
                {
                    replacements: { email: adminEmail },
                    type: db.Sequelize.QueryTypes.UPDATE
                }
            );
            console.log('✅ User activated!\n');
        } else {
            console.log('✅ User is active\n');
        }
        
        // Display final credentials
        console.log('╔════════════════════════════════════════════════════════╗');
        console.log('║   📋 FINAL ADMIN CREDENTIALS                          ║');
        console.log('╚════════════════════════════════════════════════════════╝');
        console.log('');
        console.log(`   Email:    ${adminEmail}`);
        console.log(`   Password: ${adminPassword}`);
        console.log(`   Username: ${admin.username || 'admin'}`);
        console.log(`   Role:     ${admin.role}`);
        console.log('');
        console.log('   🔗 Login URL: http://localhost:3000/admin/login');
        console.log('');
        console.log('╚════════════════════════════════════════════════════════╝\n');
        
        await db.sequelize.close();
        console.log('✅ Test completed!\n');
        
    } catch (error) {
        console.error('❌ Error testing admin login:', error);
        console.error('Error details:', error.message);
        if (error.original) {
            if (error.original.errors) {
                error.original.errors.forEach((err, index) => {
                    console.error(`  Error ${index + 1}:`, err.message);
                });
            } else {
                console.error('Original error:', error.original.message);
            }
        }
        try {
            await db.sequelize.close();
        } catch (closeError) {
            // Ignore close errors
        }
        process.exit(1);
    }
}

// Run if executed directly
if (require.main === module) {
    testAdminLogin()
        .then(() => {
            process.exit(0);
        })
        .catch((error) => {
            console.error('❌ Test failed:', error);
            process.exit(1);
        });
}

module.exports = testAdminLogin;

