# Quick Start - Tatum API Only Setup

## 🚀 5-Minute Setup Guide

### **Step 1: Get Tatum API Keys**

1. Visit: https://tatum.io
2. Sign up (free account)
3. Go to Dashboard → API Keys
4. Copy:
   - **Mainnet API Key**
   - **Testnet API Key**

### **Step 2: Backend Setup**

```bash
cd backend

# Create .env file
cp .env.tatum-only.example .env

# Edit .env file and add your keys:
```

**Minimum Required in `backend/.env`:**
```env
# Tatum API Keys (REQUIRED)
TATUM_API_KEY_MAINNET=your_mainnet_key_here
TATUM_API_KEY_TESTNET=your_testnet_key_here
TATUM_BASE_URL=https://api.tatum.io/v3

# Environment
NODE_ENV=development  # or 'production'

# Database (REQUIRED)
DB_HOST=localhost
DB_PORT=1433
DB_NAME=blockdigit_wallet
DB_USERNAME=sa
DB_PASSWORD=your_password

# Security (REQUIRED - generate random 32+ char strings)
JWT_SECRET=generate_random_32_characters_here
JWT_REFRESH_SECRET=generate_random_32_characters_here
WALLET_ENCRYPTION_KEY=generate_random_32_characters_here
```

**Generate Security Keys:**
```bash
# On Linux/Mac:
openssl rand -hex 32

# On Windows (PowerShell):
-join ((48..57) + (65..90) + (97..122) | Get-Random -Count 32 | % {[char]$_})
```

### **Step 3: Frontend Setup**

```bash
cd frontend

# Create .env.local
cp env.local.example .env.local
```

**Required in `frontend/.env.local`:**
```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api/v1
```

### **Step 4: Verify Configuration**

```bash
# In backend directory
cd backend
node src/scripts/verifyTatumConfiguration.js
```

**Expected Output:**
```
✅ Tatum API Key: TESTNET configured
✅ Providers Created: 4/4 networks
✅ All core functions: Working with Tatum API
🎉 Tatum configuration is correct!
```

### **Step 5: Start Services**

**Terminal 1 - Backend:**
```bash
cd backend
npm install  # if not done
npm start
```

**Terminal 2 - Frontend:**
```bash
cd frontend
npm install  # if not done
npm run dev
```

### **Step 6: Test**

1. Open: http://localhost:3000
2. Register new user
3. Check wallet page - should show wallet address
4. Balance should load (via Tatum API)

## ✅ Verification Checklist

- [ ] Tatum API keys added to `backend/.env`
- [ ] Database credentials correct
- [ ] Security keys generated (32+ chars)
- [ ] Frontend `.env.local` created
- [ ] Verification script passes
- [ ] Backend starts without errors
- [ ] Frontend connects to backend
- [ ] Can register user
- [ ] Wallet address generated
- [ ] Balance loads on wallet page

## 🎯 That's It!

Your system is now configured to work with **Tatum API only**. All blockchain operations use Tatum as the primary provider.

---

**Need Help?**
- Check `TATUM_SETUP_VERIFICATION.md` for detailed verification
- Check `COMPLETE_SETUP_GUIDE.md` for full documentation

