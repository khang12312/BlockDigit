# 🔄 MySQL Migration & Admin-Controlled System Guide

**Date**: November 7, 2025  
**Status**: Migration Plan  
**Goal**: Convert MongoDB to MySQL and make all settings admin-controlled

---

## 📋 Overview

### **Changes:**
1. ✅ Replace MongoDB with MySQL
2. ✅ Remove external API key dependencies
3. ✅ Create admin panel for all settings
4. ✅ Admin controls: API keys, conversion rates, pricing, blockchain settings
5. ✅ Simplified architecture - no hardcoded external services

---

## 🗄️ MySQL Database Schema

### **Core Tables:**

```sql
-- Users Table
CREATE TABLE users (
    id INT PRIMARY KEY AUTO_INCREMENT,
    email VARCHAR(255) UNIQUE NOT NULL,
    username VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    first_name VARCHAR(100),
    last_name VARCHAR(100),
    phone VARCHAR(20),
    referral_code VARCHAR(20) UNIQUE NOT NULL,
    referred_by INT,
    kyc_status ENUM('none', 'pending', 'approved', 'rejected') DEFAULT 'none',
    kyc_level INT DEFAULT 0,
    email_verified BOOLEAN DEFAULT FALSE,
    is_active BOOLEAN DEFAULT TRUE,
    is_admin BOOLEAN DEFAULT FALSE,
    admin_role ENUM('super', 'payout', 'report', 'notification') NULL,
    balance DECIMAL(20, 8) DEFAULT 0,
    mining_balance DECIMAL(20, 8) DEFAULT 0,
    staking_balance DECIMAL(20, 8) DEFAULT 0,
    total_referrals INT DEFAULT 0,
    direct_referrals INT DEFAULT 0,
    failed_login_attempts INT DEFAULT 0,
    locked_until DATETIME NULL,
    last_login DATETIME,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (referred_by) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_referral_code (referral_code),
    INDEX idx_email (email),
    INDEX idx_referred_by (referred_by)
);

-- Wallet Addresses Table
CREATE TABLE wallet_addresses (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    network VARCHAR(50) NOT NULL,
    address VARCHAR(255) NOT NULL,
    token_type VARCHAR(50) DEFAULT 'native',
    is_verified BOOLEAN DEFAULT FALSE,
    is_primary BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE KEY unique_user_network (user_id, network, token_type),
    INDEX idx_address (address)
);

-- Mining Packages Table
CREATE TABLE mining_packages (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    price DECIMAL(10, 2) NOT NULL,
    reward_amount DECIMAL(20, 8) NOT NULL,
    reward_token VARCHAR(50) DEFAULT 'USDT.z',
    duration_days INT NOT NULL,
    required_referrals INT DEFAULT 6,
    base_hash_rate DECIMAL(10, 2) NOT NULL,
    description TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- User Mining Table
CREATE TABLE user_mining (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    package_id INT NOT NULL,
    status ENUM('active', 'completed', 'cancelled') DEFAULT 'active',
    progress DECIMAL(5, 2) DEFAULT 0,
    mining_speed DECIMAL(5, 2) DEFAULT 1.0,
    direct_referrals INT DEFAULT 0,
    reward_started BOOLEAN DEFAULT FALSE,
    total_reward_usdtz DECIMAL(20, 8) NOT NULL,
    earned_usdtz DECIMAL(20, 8) DEFAULT 0,
    conversion_rate_used DECIMAL(10, 2),
    started_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    completed_at DATETIME NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (package_id) REFERENCES mining_packages(id),
    INDEX idx_user_status (user_id, status)
);

-- Transactions Table
CREATE TABLE transactions (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    type ENUM('deposit', 'withdrawal', 'mining_reward', 'referral_bonus', 'staking_reward', 'purchase') NOT NULL,
    amount DECIMAL(20, 8) NOT NULL,
    currency VARCHAR(20) NOT NULL,
    status ENUM('pending', 'completed', 'failed', 'cancelled') DEFAULT 'pending',
    tx_hash VARCHAR(255) NULL,
    network VARCHAR(50) NULL,
    from_address VARCHAR(255) NULL,
    to_address VARCHAR(255) NULL,
    fee DECIMAL(20, 8) DEFAULT 0,
    description TEXT,
    metadata JSON,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user_type (user_id, type),
    INDEX idx_status (status),
    INDEX idx_tx_hash (tx_hash)
);

-- Withdrawal Requests Table
CREATE TABLE withdrawal_requests (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    amount DECIMAL(20, 8) NOT NULL,
    currency VARCHAR(20) NOT NULL,
    wallet_address VARCHAR(255) NOT NULL,
    network VARCHAR(50) NOT NULL,
    status ENUM('pending', 'approved', 'rejected', 'completed', 'failed') DEFAULT 'pending',
    tx_hash VARCHAR(255) NULL,
    fee DECIMAL(20, 8) DEFAULT 0,
    reviewed_by INT NULL,
    reviewed_at DATETIME NULL,
    processed_at DATETIME NULL,
    failure_reason TEXT NULL,
    notes TEXT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (reviewed_by) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_user_status (user_id, status),
    INDEX idx_status (status)
);

-- System Settings Table (Admin Controlled)
CREATE TABLE system_settings (
    id INT PRIMARY KEY AUTO_INCREMENT,
    setting_key VARCHAR(100) UNIQUE NOT NULL,
    setting_value TEXT NOT NULL,
    setting_type ENUM('string', 'number', 'boolean', 'json') DEFAULT 'string',
    category VARCHAR(50) NOT NULL,
    description TEXT,
    is_encrypted BOOLEAN DEFAULT FALSE,
    updated_by INT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_category (category),
    INDEX idx_key (setting_key)
);

-- Conversion Rates Table
CREATE TABLE conversion_rates (
    id INT PRIMARY KEY AUTO_INCREMENT,
    from_currency VARCHAR(20) NOT NULL,
    to_currency VARCHAR(20) NOT NULL,
    rate DECIMAL(20, 8) NOT NULL,
    effective_date DATE NOT NULL,
    set_by INT NOT NULL,
    notes TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (set_by) REFERENCES users(id),
    UNIQUE KEY unique_rate_date (from_currency, to_currency, effective_date),
    INDEX idx_currencies (from_currency, to_currency),
    INDEX idx_date (effective_date)
);

-- Crypto Prices Table (Admin Managed)
CREATE TABLE crypto_prices (
    id INT PRIMARY KEY AUTO_INCREMENT,
    symbol VARCHAR(20) NOT NULL,
    name VARCHAR(100) NOT NULL,
    price_usd DECIMAL(20, 8) NOT NULL,
    price_source VARCHAR(50) DEFAULT 'manual',
    updated_by INT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL,
    UNIQUE KEY unique_symbol (symbol),
    INDEX idx_symbol (symbol)
);

-- Staking Pools Table
CREATE TABLE staking_pools (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    token VARCHAR(50) NOT NULL,
    apy DECIMAL(5, 2) NOT NULL,
    min_stake DECIMAL(20, 8) NOT NULL,
    max_stake DECIMAL(20, 8) NULL,
    lock_period_days INT NOT NULL,
    total_staked DECIMAL(20, 8) DEFAULT 0,
    max_pool_size DECIMAL(20, 8) NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- User Staking Table
CREATE TABLE user_staking (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    pool_id INT NOT NULL,
    amount DECIMAL(20, 8) NOT NULL,
    status ENUM('active', 'completed', 'withdrawn') DEFAULT 'active',
    apy_at_stake DECIMAL(5, 2) NOT NULL,
    rewards_earned DECIMAL(20, 8) DEFAULT 0,
    started_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    unlock_at DATETIME NOT NULL,
    withdrawn_at DATETIME NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (pool_id) REFERENCES staking_pools(id),
    INDEX idx_user_status (user_id, status)
);

-- KYC Documents Table
CREATE TABLE kyc_documents (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    document_type ENUM('id_front', 'id_back', 'selfie', 'proof_address') NOT NULL,
    file_path VARCHAR(255) NOT NULL,
    file_name VARCHAR(255) NOT NULL,
    status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
    reviewed_by INT NULL,
    reviewed_at DATETIME NULL,
    rejection_reason TEXT NULL,
    uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (reviewed_by) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_user_status (user_id, status)
);

-- Announcements Table
CREATE TABLE announcements (
    id INT PRIMARY KEY AUTO_INCREMENT,
    title VARCHAR(255) NOT NULL,
    content TEXT NOT NULL,
    priority ENUM('low', 'normal', 'high', 'urgent') DEFAULT 'normal',
    target_audience ENUM('all', 'verified', 'miners', 'stakers') DEFAULT 'all',
    is_active BOOLEAN DEFAULT TRUE,
    created_by INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    expires_at DATETIME NULL,
    FOREIGN KEY (created_by) REFERENCES users(id),
    INDEX idx_active (is_active),
    INDEX idx_priority (priority)
);

-- Audit Logs Table
CREATE TABLE audit_logs (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NULL,
    action VARCHAR(100) NOT NULL,
    entity_type VARCHAR(50) NOT NULL,
    entity_id INT NULL,
    old_values JSON NULL,
    new_values JSON NULL,
    ip_address VARCHAR(45),
    user_agent TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_user (user_id),
    INDEX idx_action (action),
    INDEX idx_created (created_at)
);

-- Email Verification Table
CREATE TABLE email_verifications (
    id INT PRIMARY KEY AUTO_INCREMENT,
    email VARCHAR(255) NOT NULL,
    otp VARCHAR(10) NOT NULL,
    purpose ENUM('registration', 'password_reset', 'email_change') NOT NULL,
    attempts INT DEFAULT 0,
    is_verified BOOLEAN DEFAULT FALSE,
    expires_at DATETIME NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_email_otp (email, otp),
    INDEX idx_expires (expires_at)
);

-- Referral Tree Table (for tracking multi-level referrals)
CREATE TABLE referral_tree (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    referrer_id INT NOT NULL,
    level INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (referrer_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE KEY unique_user_referrer (user_id, referrer_id),
    INDEX idx_referrer_level (referrer_id, level)
);
```

---

## 📦 Package.json Updates

### **Remove:**
```json
"mongoose": "^7.6.0",
"mongodb": "^6.20.0"
```

### **Add:**
```json
"mysql2": "^3.6.5",
"sequelize": "^6.35.0",
"sequelize-cli": "^6.6.2"
```

---

## 🔧 Files to Remove

### **Services to Remove:**
- ❌ `backend/src/services/blockchain.js` (move to admin-controlled)
- ❌ `backend/src/services/cryptoPricing.js` (admin will set prices)
- ❌ `backend/src/services/kycService.js` (manual KYC only)
- ❌ `backend/src/services/twoFactorService.js` (not needed initially)
- ❌ `backend/src/services/cacheService.js` (Redis - optional)

### **Models to Remove:**
- ❌ All Mongoose models in `backend/src/models/*.js`
- ✅ Replace with Sequelize models

### **Configuration to Remove:**
- ❌ `backend/src/config/redis.js`
- ❌ External API configurations

---

## 🎯 Admin-Controlled Settings

### **System Settings Categories:**

1. **Blockchain Settings**
   - Hot wallet address
   - Hot wallet private key (encrypted)
   - Supported networks (Ethereum, Polygon, BSC)
   - Gas price limits
   - Withdrawal limits

2. **Payment Settings**
   - Supported currencies
   - Minimum deposit amounts
   - Withdrawal fees
   - Processing fees

3. **Mining Settings**
   - Speed multipliers
   - Reward calculation formulas
   - Level requirements

4. **Conversion Rates**
   - USDT to USDT.z rate
   - Daily rate updates
   - Historical rates

5. **Pricing**
   - Crypto prices (manual or API)
   - Update frequency
   - Price sources

6. **Email Settings**
   - SMTP host
   - SMTP port
   - Email credentials
   - Email templates

7. **Security Settings**
   - JWT secrets
   - Encryption keys
   - Rate limits
   - Session timeouts

---

## 🚀 Implementation Steps

### **Step 1: Install MySQL Dependencies**
```bash
cd backend
npm install mysql2 sequelize sequelize-cli
npm uninstall mongoose mongodb
```

### **Step 2: Initialize Sequelize**
```bash
npx sequelize-cli init
```

This creates:
- `config/config.json` - Database configuration
- `models/` - Sequelize models
- `migrations/` - Database migrations
- `seeders/` - Database seeders

### **Step 3: Configure Database**
Update `backend/config/config.json`:
```json
{
  "development": {
    "username": "root",
    "password": "your_password",
    "database": "blockdigit_wallet",
    "host": "127.0.0.1",
    "dialect": "mysql",
    "logging": false
  },
  "production": {
    "username": "root",
    "password": "your_password",
    "database": "blockdigit_wallet_prod",
    "host": "127.0.0.1",
    "dialect": "mysql",
    "logging": false
  }
}
```

### **Step 4: Create Database**
```bash
npx sequelize-cli db:create
```

### **Step 5: Run Migrations**
```bash
npx sequelize-cli db:migrate
```

### **Step 6: Seed Initial Data**
```bash
npx sequelize-cli db:seed:all
```

---

## 📊 Admin Panel Features

### **New Admin Routes:**

1. **System Settings Management**
   - `GET /api/v1/admin/settings` - Get all settings
   - `GET /api/v1/admin/settings/:category` - Get by category
   - `PUT /api/v1/admin/settings/:key` - Update setting
   - `POST /api/v1/admin/settings` - Create setting

2. **Blockchain Management**
   - `POST /api/v1/admin/blockchain/hot-wallet` - Set hot wallet
   - `GET /api/v1/admin/blockchain/balance` - Check hot wallet balance
   - `POST /api/v1/admin/blockchain/test-transaction` - Test transaction

3. **Price Management**
   - `GET /api/v1/admin/prices` - Get all prices
   - `PUT /api/v1/admin/prices/:symbol` - Update price
   - `POST /api/v1/admin/prices/bulk-update` - Bulk update

4. **Conversion Rate Management**
   - Already implemented ✅

---

## 🔐 Security Considerations

### **Encrypted Settings:**
Settings that should be encrypted in database:
- Hot wallet private key
- SMTP passwords
- API keys (if any)
- JWT secrets

### **Encryption Implementation:**
```javascript
const crypto = require('crypto');

// Encrypt sensitive data
function encrypt(text) {
    const cipher = crypto.createCipheriv('aes-256-cbc', 
        Buffer.from(process.env.ENCRYPTION_KEY, 'hex'), 
        Buffer.alloc(16, 0)
    );
    let encrypted = cipher.update(text, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    return encrypted;
}

// Decrypt sensitive data
function decrypt(encrypted) {
    const decipher = crypto.createDecipheriv('aes-256-cbc', 
        Buffer.from(process.env.ENCRYPTION_KEY, 'hex'), 
        Buffer.alloc(16, 0)
    );
    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
}
```

---

## 📝 Migration Checklist

- [ ] Install MySQL and create database
- [ ] Install Sequelize dependencies
- [ ] Create all Sequelize models
- [ ] Create migration files
- [ ] Run migrations
- [ ] Create seed files
- [ ] Update all routes to use Sequelize
- [ ] Create admin settings management
- [ ] Test all functionality
- [ ] Update frontend API calls
- [ ] Remove old MongoDB files
- [ ] Update documentation

---

## 🎉 Benefits

### **After Migration:**
1. ✅ **No External Dependencies** - All controlled by admin
2. ✅ **Better Data Integrity** - MySQL ACID compliance
3. ✅ **Easier Queries** - SQL joins and relationships
4. ✅ **Admin Control** - All settings in database
5. ✅ **Cost Savings** - No external API fees
6. ✅ **Flexibility** - Easy to modify settings
7. ✅ **Security** - Encrypted sensitive data
8. ✅ **Scalability** - MySQL performance

---

**Next**: Would you like me to start implementing the MySQL migration?
