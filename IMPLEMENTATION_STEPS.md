# 🚀 MySQL Migration - Step-by-Step Implementation

**Date**: November 7, 2025  
**Status**: Ready to Implement  
**Estimated Time**: 4-6 hours

---

## 📋 Prerequisites

### **1. Install MySQL**
```bash
# Windows (using Chocolatey)
choco install mysql

# Or download from: https://dev.mysql.com/downloads/mysql/

# Start MySQL service
net start MySQL80
```

### **2. Create Database**
```sql
-- Login to MySQL
mysql -u root -p

-- Create database
CREATE DATABASE blockdigit_wallet CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Create user (optional)
CREATE USER 'blockdigit'@'localhost' IDENTIFIED BY 'your_secure_password';
GRANT ALL PRIVILEGES ON blockdigit_wallet.* TO 'blockdigit'@'localhost';
FLUSH PRIVILEGES;

-- Exit
EXIT;
```

---

## 🔧 Step 1: Update Dependencies

### **Install MySQL Packages**
```bash
cd backend
npm install mysql2 sequelize
npm install --save-dev sequelize-cli
```

### **Remove MongoDB Packages**
```bash
npm uninstall mongoose mongodb
```

### **Update package.json scripts**
Add these scripts:
```json
{
  "scripts": {
    "db:create": "npx sequelize-cli db:create",
    "db:migrate": "npx sequelize-cli db:migrate",
    "db:migrate:undo": "npx sequelize-cli db:migrate:undo",
    "db:seed": "npx sequelize-cli db:seed:all",
    "db:seed:undo": "npx sequelize-cli db:seed:undo:all",
    "db:reset": "npx sequelize-cli db:drop && npx sequelize-cli db:create && npx sequelize-cli db:migrate && npx sequelize-cli db:seed:all"
  }
}
```

---

## 🔧 Step 2: Update Environment Variables

### **Update backend/.env**
```env
# ==========================================
# DATABASE - MYSQL
# ==========================================
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USERNAME=root
DB_PASSWORD=your_mysql_password
DB_NAME=blockdigit_wallet

# ==========================================
# SECURITY & AUTHENTICATION
# ==========================================
JWT_SECRET=f76e75f3488469118a6755c579a08b1bc2710cb1c46f96bf3f482928b3aedbf2
JWT_REFRESH_SECRET=7a298863e23a70f7dcb355c1bea92dab38575cb39921421a2652ba92d8b50f5e
ENCRYPTION_KEY=7f4a0a5742cbad30b7fc5bf13bb0fa56562f5093e2ac4460d9957007882b68eb
BCRYPT_ROUNDS=12

# ==========================================
# SERVER CONFIGURATION
# ==========================================
NODE_ENV=development
PORT=5000
API_VERSION=v1
FRONTEND_URL=http://localhost:3000

# ==========================================
# EMAIL CONFIGURATION (Admin Controlled)
# ==========================================
# These will be moved to database (system_settings table)
# Keep here temporarily for migration
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_app_password

# ==========================================
# ADMIN SETTINGS
# ==========================================
# All other settings will be in database
# Admin can configure via admin panel
```

---

## 🔧 Step 3: Create Remaining Sequelize Models

I've created the base structure. You need to create these additional models in `backend/src/models/sequelize/`:

### **Models to Create:**
1. ✅ User.js (Created)
2. ✅ SystemSetting.js (Created)
3. ⚠️ WalletAddress.js
4. ⚠️ MiningPackage.js
5. ⚠️ UserMining.js
6. ⚠️ Transaction.js
7. ⚠️ WithdrawalRequest.js
8. ⚠️ ConversionRate.js
9. ⚠️ CryptoPrice.js
10. ⚠️ StakingPool.js
11. ⚠️ UserStaking.js
12. ⚠️ KYCDocument.js
13. ⚠️ Announcement.js
14. ⚠️ AuditLog.js
15. ⚠️ EmailVerification.js
16. ⚠️ ReferralTree.js

---

## 🔧 Step 4: Update Server.js

### **Replace MongoDB connection with Sequelize**

```javascript
// OLD (MongoDB)
const mongoose = require('mongoose');
await mongoose.connect(process.env.MONGODB_URI);

// NEW (MySQL/Sequelize)
const { sequelize, testConnection, syncDatabase } = require('./models/sequelize');

// Test connection
await testConnection();

// Sync database (development only)
if (process.env.NODE_ENV === 'development') {
    await syncDatabase(false); // Don't force drop tables
}
```

---

## 🔧 Step 5: Create Migration Files

### **Generate migrations**
```bash
# User table
npx sequelize-cli migration:generate --name create-users-table

# System settings table
npx sequelize-cli migration:generate --name create-system-settings-table

# Mining tables
npx sequelize-cli migration:generate --name create-mining-tables

# Transaction tables
npx sequelize-cli migration:generate --name create-transaction-tables

# Staking tables
npx sequelize-cli migration:generate --name create-staking-tables

# KYC tables
npx sequelize-cli migration:generate --name create-kyc-tables

# Admin tables
npx sequelize-cli migration:generate --name create-admin-tables
```

---

## 🔧 Step 6: Create Seed Files

### **Generate seeders**
```bash
# Super admin
npx sequelize-cli seed:generate --name create-super-admin

# Mining packages
npx sequelize-cli seed:generate --name create-mining-packages

# Staking pools
npx sequelize-cli seed:generate --name create-staking-pools

# Default system settings
npx sequelize-cli seed:generate --name create-default-settings

# Conversion rates
npx sequelize-cli seed:generate --name create-initial-conversion-rates
```

---

## 🔧 Step 7: Update Routes

### **Update all route files to use Sequelize**

Example transformation:

```javascript
// OLD (Mongoose)
const User = require('../models/User');
const user = await User.findOne({ email });

// NEW (Sequelize)
const { User } = require('../models/sequelize');
const user = await User.findOne({ where: { email } });
```

### **Key Differences:**

| Mongoose | Sequelize |
|----------|-----------|
| `Model.findOne({ field })` | `Model.findOne({ where: { field } })` |
| `Model.find({ field })` | `Model.findAll({ where: { field } })` |
| `Model.findById(id)` | `Model.findByPk(id)` |
| `new Model(data).save()` | `Model.create(data)` |
| `doc.save()` | `instance.save()` |
| `Model.findByIdAndUpdate()` | `instance.update()` or `Model.update()` |
| `Model.findByIdAndDelete()` | `instance.destroy()` or `Model.destroy()` |

---

## 🔧 Step 8: Create Admin Settings Management

### **New Admin Routes**

Create `backend/src/routes/admin/systemSettings.js`:

```javascript
const express = require('express');
const router = express.Router();
const { SystemSetting } = require('../../models/sequelize');
const { adminAuth } = require('../../middleware/auth');

// Get all settings
router.get('/', adminAuth, async (req, res) => {
    try {
        const settings = await SystemSetting.findAll();
        res.json({
            success: true,
            data: settings.map(s => ({
                ...s.toJSON(),
                value: s.getParsedValue()
            }))
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// Get settings by category
router.get('/category/:category', adminAuth, async (req, res) => {
    try {
        const settings = await SystemSetting.getByCategory(req.params.category);
        res.json({
            success: true,
            data: settings
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// Update setting
router.put('/:key', adminAuth, async (req, res) => {
    try {
        const { value, type, category, description, isEncrypted } = req.body;
        
        const setting = await SystemSetting.setSetting(
            req.params.key,
            value,
            {
                type,
                category,
                description,
                isEncrypted,
                updatedBy: req.user.userId
            }
        );
        
        res.json({
            success: true,
            message: 'Setting updated successfully',
            data: setting
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// Create setting
router.post('/', adminAuth, async (req, res) => {
    try {
        const { key, value, type, category, description, isEncrypted } = req.body;
        
        const setting = await SystemSetting.create({
            setting_key: key,
            setting_value: value,
            setting_type: type || 'string',
            category: category || 'general',
            description,
            is_encrypted: isEncrypted || false,
            updated_by: req.user.userId
        });
        
        res.json({
            success: true,
            message: 'Setting created successfully',
            data: setting
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// Delete setting
router.delete('/:key', adminAuth, async (req, res) => {
    try {
        await SystemSetting.destroy({
            where: { setting_key: req.params.key }
        });
        
        res.json({
            success: true,
            message: 'Setting deleted successfully'
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

module.exports = router;
```

---

## 🔧 Step 9: Create Admin-Controlled Services

### **Example: Admin-Controlled Blockchain Service**

Create `backend/src/services/adminBlockchainService.js`:

```javascript
const { SystemSetting } = require('../models/sequelize');
const { ethers } = require('ethers');

class AdminBlockchainService {
    constructor() {
        this.providers = {};
        this.hotWallet = null;
    }

    async initialize() {
        // Get settings from database
        const settings = await SystemSetting.getByCategory('blockchain');
        
        // Initialize providers
        if (settings.ethereum_rpc_url) {
            this.providers.ethereum = new ethers.JsonRpcProvider(settings.ethereum_rpc_url);
        }
        
        if (settings.polygon_rpc_url) {
            this.providers.polygon = new ethers.JsonRpcProvider(settings.polygon_rpc_url);
        }
        
        // Initialize hot wallet
        if (settings.hot_wallet_private_key) {
            const network = settings.withdrawal_network || 'polygon';
            this.hotWallet = new ethers.Wallet(
                settings.hot_wallet_private_key,
                this.providers[network]
            );
        }
    }

    async getBalance(address, network = 'ethereum') {
        if (!this.providers[network]) {
            await this.initialize();
        }
        
        const balance = await this.providers[network].getBalance(address);
        return ethers.formatEther(balance);
    }

    async sendTransaction(to, amount, network = 'polygon') {
        if (!this.hotWallet) {
            await this.initialize();
        }
        
        const tx = await this.hotWallet.sendTransaction({
            to,
            value: ethers.parseEther(amount.toString())
        });
        
        return tx;
    }
}

module.exports = new AdminBlockchainService();
```

---

## 🔧 Step 10: Files to Remove

### **Delete these files:**
```bash
# MongoDB models
rm -rf backend/src/models/*.js (except sequelize folder)

# External API services
rm backend/src/services/blockchain.js
rm backend/src/services/cryptoPricing.js
rm backend/src/services/kycService.js
rm backend/src/services/twoFactorService.js

# Redis config (optional)
rm backend/src/config/redis.js

# Old scripts
rm backend/src/scripts/seedDatabase.js (replace with Sequelize seeders)
```

---

## 🔧 Step 11: Run Migration

### **Execute in order:**
```bash
cd backend

# 1. Create database
npm run db:create

# 2. Run migrations
npm run db:migrate

# 3. Seed initial data
npm run db:seed

# 4. Start server
npm run dev
```

---

## 🔧 Step 12: Initial Admin Setup

### **Create super admin via API:**
```bash
POST http://localhost:5000/api/v1/auth/register
{
  "email": "admin@blockdigit.com",
  "username": "superadmin",
  "password": "SecureAdmin123!",
  "firstName": "Super",
  "lastName": "Admin"
}

# Then manually update in database:
UPDATE users SET is_admin = 1, admin_role = 'super' WHERE email = 'admin@blockdigit.com';
```

---

## 🔧 Step 13: Configure Initial Settings

### **Via Admin Panel or API:**
```javascript
// Blockchain settings
POST /api/v1/admin/settings
{
  "key": "ethereum_rpc_url",
  "value": "https://eth-mainnet.g.alchemy.com/v2/YOUR_KEY",
  "type": "string",
  "category": "blockchain",
  "description": "Ethereum RPC URL"
}

// Email settings
POST /api/v1/admin/settings
{
  "key": "smtp_host",
  "value": "smtp.gmail.com",
  "type": "string",
  "category": "email",
  "description": "SMTP host"
}

// Hot wallet (encrypted)
POST /api/v1/admin/settings
{
  "key": "hot_wallet_private_key",
  "value": "0x...",
  "type": "string",
  "category": "blockchain",
  "description": "Hot wallet private key",
  "isEncrypted": true
}
```

---

## ✅ Verification Checklist

- [ ] MySQL installed and running
- [ ] Database created
- [ ] Dependencies installed
- [ ] Environment variables updated
- [ ] All Sequelize models created
- [ ] Migrations created and run
- [ ] Seeders created and run
- [ ] Routes updated to use Sequelize
- [ ] Admin settings routes created
- [ ] Old MongoDB files removed
- [ ] Server starts without errors
- [ ] Can create users
- [ ] Can login
- [ ] Admin panel accessible
- [ ] Settings management working

---

## 🎉 Benefits After Migration

1. ✅ **No External API Dependencies** - All controlled by admin
2. ✅ **Better Performance** - MySQL is faster for relational data
3. ✅ **ACID Compliance** - Better data integrity
4. ✅ **Easier Queries** - SQL joins vs MongoDB aggregations
5. ✅ **Admin Control** - All settings in database
6. ✅ **Cost Savings** - No external API fees
7. ✅ **Flexibility** - Easy to modify settings without code changes
8. ✅ **Security** - Encrypted sensitive settings

---

## 📞 Need Help?

If you encounter issues:
1. Check MySQL service is running
2. Verify database credentials in .env
3. Check Sequelize connection logs
4. Review migration errors
5. Test each model individually

---

**Ready to start?** Let me know and I'll help you with each step!
