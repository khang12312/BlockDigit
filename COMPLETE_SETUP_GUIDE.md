# Complete Setup Guide - Tatum API Only Configuration

## 📍 **Where All Keys and Setup Files Are Located**

### **1. Backend Environment File**
**Location:** `backend/.env` (create this file)

**Copy from:** `backend/.env.tatum-only.example` (I created this for you)

**Required Configuration:**
```env
# ============================================
# REQUIRED - Tatum API Keys (PRIMARY PROVIDER)
# ============================================
TATUM_API_KEY_MAINNET=your_mainnet_key_from_tatum_io
TATUM_API_KEY_TESTNET=your_testnet_key_from_tatum_io
TATUM_BASE_URL=https://api.tatum.io/v3

# ============================================
# REQUIRED - Database
# ============================================
NODE_ENV=development  # or 'production'
DB_HOST=localhost
DB_PORT=1433
DB_INSTANCE=SQLEXPRESS
DB_NAME=blockdigit_wallet
DB_USERNAME=sa
DB_PASSWORD=your_db_password

# ============================================
# REQUIRED - Security Keys
# ============================================
JWT_SECRET=your_32_character_jwt_secret_here
JWT_REFRESH_SECRET=your_32_character_refresh_secret_here
WALLET_ENCRYPTION_KEY=your_32_character_wallet_encryption_key_here
```

### **2. Frontend Environment File**
**Location:** `frontend/.env.local` (create this file)

**Required Configuration:**
```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:5000/api/v1
```

## 🔑 **How Tatum API is Used**

### **Primary Provider (Always Used First):**

1. **Balance Checking**
   - Endpoint: `/blockchain/account/balance/{chain}/{address}`
   - Used in: `backend/src/services/blockchain.js` → `getBalance()`

2. **Transaction Details**
   - Endpoint: `/blockchain/transaction/{chain}/{txHash}`
   - Used in: `backend/src/services/blockchain.js` → `getTransaction()`

3. **RPC Gateway**
   - URL: `https://x-api-key:{KEY}@ethereum.gateway.tatum.io`
   - Used for: Sending transactions, reading blockchain data

### **Code Locations:**

1. **`backend/src/services/blockchain.js`**
   - Lines 11-15: Tatum API key configuration
   - Lines 18-29: Tatum RPC Gateway setup
   - Lines 38-43: Tatum providers initialization
   - Lines 173-200: Tatum API request method
   - Lines 242-289: Balance checking (uses Tatum first)
   - Lines 340-383: Transaction details (uses Tatum first)

2. **`backend/src/routes/wallet.js`**
   - Uses `blockchainService` (which uses Tatum)
   - Wallet generation, balance, transactions

3. **`backend/src/routes/auth.js`**
   - Wallet creation on registration/login
   - Uses `blockchainService.generateWallet()`

## 💳 **Payment Setup Analysis**

### **Current Payment System:**

**File:** `backend/src/services/payment.js`
- Currently a placeholder
- Uses NOWPayments (optional)

**File:** `backend/src/routes/payments.js`
- Lines 69-185: Deposit endpoint
- Uses NOWPayments API (optional)
- Falls back to mock payment in development

### **For Tatum-Only Setup:**

**You DON'T need NOWPayments!** Users can:

1. **Deposit:** Send crypto directly to their wallet address
   - Get address from wallet page
   - Send from any exchange/wallet
   - Balance updates automatically

2. **Withdraw:** Admin processes blockchain transactions
   - Uses Tatum RPC to send transactions
   - No payment gateway needed

## ✅ **What Works with Tatum Only**

### **Fully Functional (No Other Services Needed):**

✅ **Wallet Operations:**
- Generate wallet (local, no API)
- Get balance (Tatum API)
- View transactions (Tatum API)
- Reveal private key (local decryption)

✅ **Blockchain Operations:**
- Check balances (Tatum API)
- Send transactions (Tatum RPC)
- Get transaction details (Tatum API)
- Token balances (Tatum RPC)

✅ **Multi-Network Support:**
- Ethereum (Tatum)
- Polygon (Tatum)
- BSC (Tatum)
- Sepolia Testnet (Tatum)

✅ **User Features:**
- Each user gets unique address
- Non-custodial wallets
- Direct deposits to wallet
- Blockchain withdrawals

## 🔄 **Fallback System**

### **Priority Order:**

```
1. Tatum API ✅ (PRIMARY - Always Used First)
   ↓ (if fails)
2. Tatum RPC Gateway ✅ (PRIMARY - Always Used Second)
   ↓ (if fails)
3. Alchemy (OPTIONAL - only if configured)
   ↓ (if fails)
4. Infura (OPTIONAL - only if configured)
   ↓ (if fails)
5. Public RPC (FREE - Always Available)
```

### **With Tatum Only:**
- Steps 1-2: ✅ Work (Tatum)
- Steps 3-4: ⏭️ Skip (not configured)
- Step 5: ✅ Works (free public RPC)

## 📝 **Complete Setup Steps**

### **Step 1: Get Tatum API Keys**

1. Visit: https://tatum.io
2. Sign up (free account)
3. Go to Dashboard → API Keys
4. Copy:
   - Mainnet API Key
   - Testnet API Key

### **Step 2: Create Backend .env**

```bash
cd backend
# Copy the example file I created
cp .env.tatum-only.example .env
```

Edit `backend/.env`:
```env
# Add your Tatum keys
TATUM_API_KEY_MAINNET=your_actual_mainnet_key
TATUM_API_KEY_TESTNET=your_actual_testnet_key

# Add database credentials
DB_PASSWORD=your_actual_password

# Generate random keys for security
JWT_SECRET=generate_random_32_chars_here
JWT_REFRESH_SECRET=generate_random_32_chars_here
WALLET_ENCRYPTION_KEY=generate_random_32_chars_here
```

### **Step 3: Create Frontend .env.local**

```bash
cd frontend
cp env.local.example .env.local
```

Edit `frontend/.env.local`:
```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:5000/api/v1
```

### **Step 4: Start Services**

```bash
# Terminal 1 - Backend
cd backend
npm install
npm start

# Terminal 2 - Frontend
cd frontend
npm install
npm run dev
```

## 🎯 **Key Configuration Points**

### **Environment Mode:**

```env
# For Testing (Testnet)
NODE_ENV=development
# Uses: TATUM_API_KEY_TESTNET

# For Production (Mainnet - Real Money)
NODE_ENV=production
# Uses: TATUM_API_KEY_MAINNET
```

### **Tatum API Key Selection:**

The system automatically selects the right key:
```javascript
// In backend/src/services/blockchain.js (line 12-14)
this.tatumApiKey = process.env.NODE_ENV === 'production' 
    ? process.env.TATUM_API_KEY_MAINNET 
    : process.env.TATUM_API_KEY_TESTNET;
```

## 📊 **File Structure Summary**

```
backend/
├── .env                          # Your configuration (create this)
├── .env.tatum-only.example       # Template I created
├── src/
│   ├── services/
│   │   └── blockchain.js        # Uses Tatum (PRIMARY)
│   ├── routes/
│   │   ├── wallet.js            # Uses blockchain service
│   │   ├── auth.js               # Wallet creation
│   │   └── payments.js           # NOWPayments (OPTIONAL)
│   └── models/
│       └── UserWallet.js         # Stores encrypted keys

frontend/
├── .env.local                    # Your configuration (create this)
├── src/
│   ├── app/
│   │   └── wallet/
│   │       └── page.tsx          # Wallet UI
│   └── lib/
│       └── api/
│           └── wallet.ts         # API calls
```

## 🔐 **Security Configuration**

### **Required Security Keys:**

1. **JWT_SECRET** (32+ characters)
   - Used for: User authentication tokens
   - Generate: `openssl rand -hex 32`

2. **JWT_REFRESH_SECRET** (32+ characters)
   - Used for: Refresh tokens
   - Generate: `openssl rand -hex 32`

3. **WALLET_ENCRYPTION_KEY** (32+ characters)
   - Used for: Encrypting private keys
   - Generate: `openssl rand -hex 32`

## ✅ **Verification Checklist**

After setup, verify:

- [ ] Tatum API keys added to `backend/.env`
- [ ] Database credentials correct
- [ ] Security keys generated (32+ chars each)
- [ ] Frontend API URL configured
- [ ] Backend starts without errors
- [ ] Frontend connects to backend
- [ ] Can create user account
- [ ] Wallet address generated automatically
- [ ] Can view wallet balance
- [ ] Can see wallet address

## 🚨 **Important Notes**

1. **Tatum is Primary:** All blockchain operations use Tatum first
2. **Other Services Optional:** Alchemy/Infura only if you configure them
3. **Payment Gateway Optional:** Direct wallet deposits work fine
4. **Database Required:** SQL Server is mandatory
5. **Security Keys Required:** JWT and encryption keys are mandatory

## 📞 **Support Resources**

- Tatum Docs: https://docs.tatum.io
- Tatum Dashboard: https://dashboard.tatum.io
- Tatum Status: https://status.tatum.io

---

## 🎉 **Summary**

**Your system is configured to work with Tatum as the PRIMARY provider!**

✅ **Minimum Required:**
- Tatum API keys (Mainnet + Testnet)
- Database credentials
- Security keys (JWT + Encryption)

✅ **Everything Else:**
- Optional fallbacks
- Optional payment gateway
- Optional email service

**Just add your Tatum API keys and you're ready to go!**

