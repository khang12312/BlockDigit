# Tatum API Key Only Setup Guide

## 📋 Overview

This guide shows you how to set up the entire system using **ONLY Tatum API keys**. All other services (Alchemy, Infura, NOWPayments) are optional and will be used as fallbacks only if Tatum fails.

## 🔑 Required API Keys (TATUM ONLY)

### Minimum Required Setup:

```env
# backend/.env

# Tatum API Keys (REQUIRED)
TATUM_API_KEY_MAINNET=your_tatum_mainnet_key_here
TATUM_API_KEY_TESTNET=your_tatum_testnet_key_here
TATUM_BASE_URL=https://api.tatum.io/v3

# Environment Mode
NODE_ENV=production  # or 'development' for testnet
```

That's it! Everything else is optional.

## 📍 Where Keys Are Located

### 1. **Backend Environment File**
**Location:** `backend/.env`

**Required Keys:**
```env
# Tatum (REQUIRED)
TATUM_API_KEY_MAINNET=t-6914b5f9e023d7c20d9066cd-085e0bf0b53244f88c14dd5c
TATUM_API_KEY_TESTNET=t-6914b5f9e023d7c20d9066cd-66e90ff74b63476d83016954
TATUM_BASE_URL=https://api.tatum.io/v3

# Database (REQUIRED)
DB_HOST=localhost
DB_PORT=1433
DB_NAME=blockdigit_wallet
DB_USERNAME=sa
DB_PASSWORD=your_db_password

# JWT (REQUIRED)
JWT_SECRET=your_jwt_secret_32_chars_minimum
JWT_REFRESH_SECRET=your_refresh_secret_32_chars_minimum

# Wallet Encryption (REQUIRED)
WALLET_ENCRYPTION_KEY=your_32_character_encryption_key
```

### 2. **Frontend Environment File**
**Location:** `frontend/.env.local`

**Required Keys:**
```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:5000/api/v1
```

## 🔧 How Tatum is Used

### 1. **Blockchain Service** (`backend/src/services/blockchain.js`)

**Primary Provider:** Tatum RPC Gateway
- Uses Tatum API key for all blockchain operations
- Falls back to Alchemy/Infura only if Tatum fails
- Public RPC as final fallback

**Tatum Endpoints Used:**
- Balance checking: `/blockchain/account/balance/{chain}/{address}`
- Transaction details: `/blockchain/transaction/{chain}/{txHash}`
- RPC Gateway: `https://x-api-key:{KEY}@ethereum.gateway.tatum.io`

### 2. **Wallet Operations**
- ✅ Wallet generation (local, no API needed)
- ✅ Balance checking (Tatum API)
- ✅ Transaction sending (Tatum RPC)
- ✅ Token balance (Tatum RPC)

### 3. **Payment System**
Currently uses NOWPayments, but can work with direct wallet deposits using Tatum.

## 🚀 Simplified Setup (Tatum Only)

### Step 1: Get Tatum API Keys

1. Go to: https://tatum.io
2. Sign up for free account
3. Get your API keys:
   - Mainnet API Key
   - Testnet API Key

### Step 2: Configure Backend

Create `backend/.env`:

```env
# ============================================
# REQUIRED - Tatum API Keys
# ============================================
TATUM_API_KEY_MAINNET=your_mainnet_key_here
TATUM_API_KEY_TESTNET=your_testnet_key_here
TATUM_BASE_URL=https://api.tatum.io/v3

# ============================================
# REQUIRED - Database
# ============================================
NODE_ENV=development
DB_HOST=localhost
DB_PORT=1433
DB_INSTANCE=SQLEXPRESS
DB_NAME=blockdigit_wallet
DB_USERNAME=sa
DB_PASSWORD=your_password

# ============================================
# REQUIRED - Security
# ============================================
JWT_SECRET=your_32_character_jwt_secret_key_here
JWT_REFRESH_SECRET=your_32_character_refresh_secret_here
WALLET_ENCRYPTION_KEY=your_32_character_wallet_encryption_key

# ============================================
# OPTIONAL - Fallback Providers (Not Required)
# ============================================
# ALCHEMY_ETH_MAINNET=
# ALCHEMY_POLYGON_MAINNET=
# INFURA_MAINNET_URL=
# INFURA_POLYGON_URL=

# ============================================
# OPTIONAL - Payment Service (Not Required for Basic Wallet)
# ============================================
# NOWPAYMENTS_API_KEY=
# NOWPAYMENTS_BASE_URL=https://api.nowpayments.io/v1
# NOWPAYMENTS_IPN_SECRET=

# ============================================
# OPTIONAL - Other Services
# ============================================
PORT=5000
API_VERSION=v1
```

### Step 3: Configure Frontend

Create `frontend/.env.local`:

```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:5000/api/v1
```

## ✅ What Works with Tatum Only

### ✅ Fully Functional:
1. **Wallet Creation** - Each user gets unique address
2. **Balance Checking** - Real-time blockchain balances
3. **Transaction History** - View all transactions
4. **Multi-Network Support** - Ethereum, Polygon, BSC, Sepolia
5. **Token Balances** - ERC-20 token support
6. **Wallet Operations** - Generate, reveal, transfer

### ⚠️ Requires Additional Setup:
1. **Payment Deposits** - Currently uses NOWPayments (can be replaced with direct wallet deposits)
2. **Email Notifications** - Requires SMTP (optional)
3. **File Storage** - Uses local storage by default (AWS optional)

## 🔄 How Fallbacks Work

The system uses a tiered approach:

```
1. Tatum API (Primary) ✅
   ↓ (if fails)
2. Tatum RPC Gateway ✅
   ↓ (if fails)
3. Alchemy (Optional)
   ↓ (if fails)
4. Infura (Optional)
   ↓ (if fails)
5. Public RPC (Free, always available)
```

**With Tatum only:** Steps 1-2 work, steps 3-4 skip, step 5 as final fallback.

## 📝 Current Configuration Analysis

### Files That Use Tatum:

1. **`backend/src/services/blockchain.js`**
   - Primary: Tatum RPC Gateway
   - Fallback: Alchemy, Infura, Public RPC

2. **`backend/src/routes/wallet.js`**
   - Uses blockchain service (Tatum)
   - Wallet generation (local, no API)

3. **`backend/src/routes/payments.js`**
   - Currently uses NOWPayments
   - Can be modified to use direct wallet deposits

### Files That Use Other Services:

1. **Payment Service** (`backend/src/services/payment.js`)
   - Uses NOWPayments (optional)
   - Can be replaced with direct wallet deposits

2. **Email Service** (`backend/src/services/emailService.js`)
   - Uses SMTP (optional)
   - Not required for wallet functionality

## 🎯 Recommended Setup

### For Development/Testing:
```env
NODE_ENV=development
TATUM_API_KEY_TESTNET=your_testnet_key
```

### For Production:
```env
NODE_ENV=production
TATUM_API_KEY_MAINNET=your_mainnet_key
```

## 🔐 Security Notes

1. **Never commit `.env` files** to git
2. **Use strong encryption keys** (32+ characters)
3. **Rotate API keys** regularly
4. **Use different keys** for testnet/mainnet
5. **Keep private keys encrypted** (already implemented)

## 📊 Tatum API Limits

Free Tier:
- 5 requests/second
- 100,000 requests/month
- All networks supported

Paid Tiers:
- Higher rate limits
- Priority support
- Custom plans available

## 🧪 Testing Setup

### Test with Testnet:
```env
NODE_ENV=development
TATUM_API_KEY_TESTNET=your_testnet_key
```

### Test with Mainnet:
```env
NODE_ENV=production
TATUM_API_KEY_MAINNET=your_mainnet_key
```

## 🚨 Important Notes

1. **Tatum is Primary:** System prioritizes Tatum for all operations
2. **Fallbacks are Optional:** Alchemy/Infura only used if Tatum fails
3. **Public RPC Always Available:** Free fallback if all else fails
4. **Payment Service Separate:** NOWPayments is separate from wallet operations
5. **Database Required:** SQL Server is required (not optional)

## 📞 Support

- Tatum Docs: https://docs.tatum.io
- Tatum Dashboard: https://dashboard.tatum.io
- API Status: https://status.tatum.io

---

## Summary

✅ **Minimum Required:**
- Tatum API Keys (Mainnet + Testnet)
- Database credentials
- JWT secrets
- Wallet encryption key

✅ **Everything Else:**
- Optional fallbacks
- Can be added later
- System works without them

**Your system is already configured to work with Tatum as primary provider!**

