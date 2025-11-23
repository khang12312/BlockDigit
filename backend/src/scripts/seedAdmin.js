/**
 * Seed Admin User
 * Creates a super admin user for admin panel access
 */

require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const bcrypt = require('bcryptjs');
const db = require('../models/sequelize');

async function seedAdmin() {
    console.log('\n╔════════════════════════════════════════════════════════╗');
    console.log('║   🔐 SEEDING ADMIN USER                                ║');
    console.log('╚════════════════════════════════════════════════════════╝\n');
    
    try {
        // Connect to database
        console.log('1️⃣ Connecting to database...');
        await db.sequelize.authenticate();
        console.log('✅ Connected to database\n');
        
        // Admin credentials
        const adminEmail = 'admin@blockdigit.com';
        const adminPassword = 'Admin123!';
        const adminUsername = 'admin';
        const adminRole = 'super_admin';
        
        // Check if admin already exists - only select core attributes to avoid column errors
        let existingAdmin;
        try {
            existingAdmin = await db.User.findOne({ 
                where: { 
                    email: adminEmail 
                },
                attributes: ['id', 'email', 'username', 'role', 'is_active', 'email_verified', 'password_hash']
            });
        } catch (queryError) {
            // If query fails due to missing columns, try raw query
            console.log('⚠️  Standard query failed, trying raw query...');
            const [results] = await db.sequelize.query(
                `SELECT id, email, username, role, is_active, email_verified, password_hash 
                 FROM users 
                 WHERE email = :email`,
                {
                    replacements: { email: adminEmail },
                    type: db.Sequelize.QueryTypes.SELECT
                }
            );
            existingAdmin = results ? { id: results.id, email: results.email, username: results.username, role: results.role } : null;
        }
        
        if (existingAdmin) {
            console.log('⚠️  Admin user already exists!');
            console.log(`   Email: ${adminEmail}`);
            console.log(`   Role: ${existingAdmin.role}`);
            console.log('\n   Updating password and ensuring admin role...\n');
            
            // Update password and ensure admin role
            const hashedPassword = await bcrypt.hash(adminPassword, 12);
            
            try {
                await existingAdmin.update({
                    password_hash: hashedPassword,
                    role: adminRole,
                    is_active: true,
                    email_verified: true,
                    kyc_status: 'approved'
                });
            } catch (updateError) {
                // If update fails, use raw SQL
                console.log('⚠️  Sequelize update failed, trying raw SQL update...');
                await db.sequelize.query(
                    `UPDATE users 
                     SET password_hash = :password_hash, 
                         role = :role, 
                         is_active = 1, 
                         email_verified = 1, 
                         kyc_status = 'approved',
                         updated_at = GETDATE()
                     WHERE email = :email`,
                    {
                        replacements: {
                            password_hash: hashedPassword,
                            role: adminRole,
                            email: adminEmail
                        },
                        type: db.Sequelize.QueryTypes.UPDATE
                    }
                );
            }
            
            console.log('✅ Admin user updated successfully!\n');
            
            // Display login credentials
            console.log('╔════════════════════════════════════════════════════════╗');
            console.log('║   📋 ADMIN LOGIN CREDENTIALS                          ║');
            console.log('╚════════════════════════════════════════════════════════╝');
            console.log('');
            console.log(`   Email:    ${adminEmail}`);
            console.log(`   Password: ${adminPassword}`);
            console.log(`   Username: ${existingAdmin.username}`);
            console.log(`   Role:     ${adminRole}`);
            console.log('');
            console.log('   🔗 Login URL: http://localhost:3000/admin/login');
            console.log('');
            console.log('╚════════════════════════════════════════════════════════╝\n');
            
            await db.sequelize.close();
            return;
        }
        
        // Generate referral code
        const referralCode = Math.random().toString(36).substring(2, 10).toUpperCase();
        
        // Hash password
        console.log('2️⃣ Hashing password...');
        const hashedPassword = await bcrypt.hash(adminPassword, 12);
        console.log('✅ Password hashed\n');
        
        // Create admin user - only include fields that exist in database
        console.log('3️⃣ Creating admin user...');
        
        // Try using Sequelize create first
        let admin;
        try {
            admin = await db.User.create({
                email: adminEmail,
                username: adminUsername,
                password_hash: hashedPassword,
                first_name: 'Super',
                last_name: 'Admin',
                role: adminRole,
                is_active: true,
                email_verified: true,
                kyc_status: 'approved',
                balance: 0,
                referral_code: referralCode
            });
        } catch (createError) {
            // If Sequelize create fails, use raw SQL insert
            console.log('⚠️  Sequelize create failed, trying raw SQL insert...');
            console.log('   Create error:', createError.message);
            
            const insertQuery = `
                INSERT INTO users (email, username, password_hash, first_name, last_name, role, is_active, email_verified, kyc_status, balance, referral_code, created_at, updated_at)
                OUTPUT INSERTED.id, INSERTED.email, INSERTED.username, INSERTED.role
                VALUES (:email, :username, :password_hash, :first_name, :last_name, :role, 1, 1, 'approved', 0, :referral_code, GETDATE(), GETDATE())
            `;
            
            const insertResult = await db.sequelize.query(insertQuery, {
                replacements: {
                    email: adminEmail,
                    username: adminUsername,
                    password_hash: hashedPassword,
                    first_name: 'Super',
                    last_name: 'Admin',
                    role: adminRole,
                    referral_code: referralCode
                },
                type: db.Sequelize.QueryTypes.INSERT
            });
            
            // Get the inserted user - SQL Server OUTPUT returns results
            let createdUser;
            if (insertResult && insertResult[0] && insertResult[0].length > 0) {
                createdUser = insertResult[0][0];
            } else {
                // Fallback: query after insert
                const [queryResult] = await db.sequelize.query(
                    `SELECT id, email, username, role FROM users WHERE email = :email`,
                    {
                        replacements: { email: adminEmail },
                        type: db.Sequelize.QueryTypes.SELECT
                    }
                );
                createdUser = queryResult;
            }
            admin = { id: createdUser.id, email: createdUser.email, username: createdUser.username, role: createdUser.role };
        }
        
        console.log('✅ Admin user created successfully!\n');
        
        // Display login credentials
        console.log('╔════════════════════════════════════════════════════════╗');
        console.log('║   📋 ADMIN LOGIN CREDENTIALS                          ║');
        console.log('╚════════════════════════════════════════════════════════╝');
        console.log('');
        console.log(`   Email:    ${adminEmail}`);
        console.log(`   Password: ${adminPassword}`);
        console.log(`   Username: ${adminUsername}`);
        console.log(`   Role:     ${adminRole}`);
        console.log('');
        console.log('   🔗 Login URL: http://localhost:3000/admin/login');
        console.log('');
        console.log('   ⚠️  IMPORTANT: Change the password after first login!');
        console.log('');
        console.log('╚════════════════════════════════════════════════════════╝\n');
        
        // Close database connection
        await db.sequelize.close();
        console.log('✅ Database connection closed\n');
        
    } catch (error) {
        console.error('❌ Error seeding admin user:', error);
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
        
        if (error.errors) {
            console.error('Validation errors:');
            error.errors.forEach((err, index) => {
                console.error(`  Validation Error ${index + 1}:`, err.message);
            });
        }
        
        // Show SQL if available
        if (error.sql) {
            console.error('SQL Query:', error.sql);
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
    seedAdmin()
        .then(() => {
            console.log('✅ Admin seeding completed!\n');
            process.exit(0);
        })
        .catch((error) => {
            console.error('❌ Admin seeding failed:', error);
            process.exit(1);
        });
}

module.exports = seedAdmin;

