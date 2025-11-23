# Test Real Money from Binance - Step by Step Guide

## ⚠️ **CRITICAL: Real Money Test**

You're testing with **REAL MONEY**. Follow these steps carefully!

## 🔧 **Step 1: Configure for Mainnet (REAL MONEY)**

### **Edit Backend .env:**

```env
# Set to PRODUCTION for REAL MONEY
NODE_ENV=production

# Use MAINNET key (REAL MONEY)
TATUM_API_KEY_MAINNET=your_mainnet_key_here
TATUM_API_KEY_TESTNET=your_testnet_key_here
TATUM_BASE_URL=https://api.tatum.io/v3
```

### **Restart Backend:**

```bash
cd backend
# Stop current server (Ctrl+C if running)
npm start
```

**Look for this in console:**
```
✅ Tatum API configured (MAINNET): t-...
✅ Tatum RPC Gateway: Ready for all networks
```

## 📍 **Step 2: Get Your Wallet Address**

### **Option A: From Frontend (Easiest)**

1. **Start Frontend:**
   ```bash
   cd frontend
   npm run dev
   ```

2. **Login to your account:**
   - Go to: http://localhost:3000
   - Login with your credentials

3. **Go to Wallet Page:**
   - Click "Wallet" in navigation
   - Or go to: http://localhost:3000/wallet

4. **Copy Your Address:**
   - You'll see "Wallet Address" section
   - Click "Copy" button next to address
   - Address format: `0x...` (42 characters)

### **Option B: From API**

```bash
# First login to get token
curl -X POST http://localhost:5000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"login":"your_email","password":"your_password"}'

# Then get wallet balance (shows address)
curl -X GET "http://localhost:5000/api/v1/wallet/balance?network=ethereum" \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

## 💰 **Step 3: Transfer from Binance**

### **⚠️ CRITICAL: Network Selection**

**You MUST match the network!**

| Your Wallet Network | Binance Network Selection |
|---------------------|--------------------------|
| Ethereum | **Ethereum (ERC20)** |
| Polygon | **Polygon** |
| BSC | **BSC (BEP20)** |

**Wrong network = PERMANENT LOSS!**

### **Binance Withdrawal Steps:**

1. **Login to Binance**
2. **Go to:** Wallet → Fiat and Spot → Withdraw
3. **Select Currency:**
   - USDT (recommended for testing)
   - Or ETH, MATIC, BNB
4. **Select Network:**
   - **IMPORTANT:** Choose the network that matches your wallet
   - If your wallet is on Ethereum → Choose "Ethereum (ERC20)"
   - If your wallet is on Polygon → Choose "Polygon"
   - If your wallet is on BSC → Choose "BSC (BEP20)"
5. **Enter Wallet Address:**
   - Paste your wallet address (from Step 2)
   - **Double-check:** First 4 and last 4 characters
   - **Use copy button, don't type manually!**
6. **Enter Amount:**
   - **Start small:** $10-20 for first test
   - Verify amount is correct
7. **Review and Confirm:**
   - Check address again
   - Check network again
   - Check amount again
   - Click "Confirm"

## 🔍 **Step 4: Check if Funds Received**

### **Method 1: Wallet Page (Recommended)**

1. **Go to Wallet Page:**
   - http://localhost:3000/wallet

2. **Select Correct Network:**
   - Use dropdown at top
   - Select the network you used on Binance
   - Ethereum → Ethereum
   - Polygon → Polygon
   - BSC → BSC

3. **Click Refresh Button:**
   - Top right corner
   - Or wait for auto-refresh (60 seconds)

4. **Check Blockchain Balance Section:**
   - Look for "Blockchain Balance" card
   - Shows:
     - Native Balance (ETH/MATIC/BNB)
     - USDT Balance (if you sent USDT)

5. **What You Should See:**
   ```
   Blockchain Balance:
     Network: ethereum
     Wallet Address: 0x...
     
     Native:
       Balance: 0.001 ETH
       Symbol: ETH
     
     USDT:
       Balance: 10.00 USDT
       Symbol: USDT
   ```

### **Method 2: Check on Blockchain Explorer**

**Ethereum:**
- https://etherscan.io/address/YOUR_ADDRESS
- Replace `YOUR_ADDRESS` with your wallet address

**Polygon:**
- https://polygonscan.com/address/YOUR_ADDRESS

**BSC:**
- https://bscscan.com/address/YOUR_ADDRESS

**What to Look For:**
- Recent transactions
- Your transaction from Binance
- Current balance

### **Method 3: Check via API**

```bash
# Get balance for specific network
curl -X GET "http://localhost:5000/api/v1/wallet/balance?network=ethereum" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json"
```

**Response:**
```json
{
  "success": true,
  "data": {
    "walletAddress": "0x...",
    "blockchain": {
      "network": "ethereum",
      "walletAddress": "0x...",
      "native": {
        "balance": "0.001",
        "symbol": "ETH"
      },
      "usdt": {
        "balance": "10.00",
        "symbol": "USDT"
      }
    }
  }
}
```

## ⏱️ **Expected Timeline**

- **Binance Processing:** 5-30 minutes
- **Network Confirmation:**
  - Ethereum: 1-5 minutes (after Binance sends)
  - Polygon: 1-2 minutes
  - BSC: 1-3 minutes
- **Balance Update:** 
  - Appears within 1-2 minutes after blockchain confirmation
  - Refresh wallet page to see update

## ✅ **How It Works**

### **Balance Detection:**

1. **Tatum API Checks Balance:**
   - Endpoint: `/blockchain/account/balance/{chain}/{address}`
   - Called every time you refresh wallet page
   - Gets real-time balance from blockchain

2. **Balance Display:**
   - Shows in "Blockchain Balance" section
   - Updates automatically when you refresh
   - Shows both native currency and USDT

3. **Transaction Detection:**
   - Transactions appear in transaction history
   - Shows as "receive" type
   - Includes transaction hash

## 🐛 **Troubleshooting**

### **Balance Not Showing After 10 Minutes:**

1. **Check Network Match:**
   - Verify you selected correct network on Binance
   - Check transaction on blockchain explorer
   - Make sure network matches your wallet

2. **Check Transaction Status:**
   - Go to Binance → Withdrawal History
   - Check transaction status
   - Get transaction hash

3. **Verify on Blockchain Explorer:**
   - Search your wallet address
   - Check if transaction appears
   - Verify it reached your address

4. **Refresh Balance:**
   - Click refresh button multiple times
   - Wait 1-2 minutes between refreshes
   - Check different networks if unsure

5. **Check Backend Logs:**
   ```bash
   # Look for errors in backend console
   # Should see Tatum API calls
   ```

### **Transaction Not Found:**

1. **Verify Address:**
   - Double-check wallet address
   - Compare first/last 4 characters
   - Make sure no typos

2. **Check Network:**
   - Wrong network = funds lost!
   - Verify on blockchain explorer
   - Check if transaction is on different network

3. **Get Transaction Hash:**
   - From Binance withdrawal history
   - Search on blockchain explorer
   - Verify destination address

## 📊 **What to Expect**

### **On Wallet Page:**

After funds arrive, you'll see:

```
┌─────────────────────────────────────┐
│ Blockchain Balance                    │
├─────────────────────────────────────┤
│ Network: ethereum                     │
│ Wallet Address: 0x...                 │
│                                       │
│ Native Balance:                       │
│   0.001 ETH                           │
│                                       │
│ USDT Balance:                         │
│   10.00 USDT                          │
└─────────────────────────────────────┘
```

### **In Transaction History:**

```
Type: receive
Amount: +10.00 USDT
Status: completed
Network: ethereum
Date: [timestamp]
```

## ⚠️ **CRITICAL WARNINGS**

1. **Network Must Match:**
   - Ethereum address → Ethereum network ONLY
   - Polygon address → Polygon network ONLY
   - BSC address → BSC network ONLY
   - **Wrong network = PERMANENT LOSS!**

2. **Address Must Be Correct:**
   - Double-check before sending
   - Use copy button, don't type
   - Verify first and last 4 characters match

3. **Start Small:**
   - Test with $10-20 first
   - Verify everything works
   - Then send larger amounts

4. **Transaction is Irreversible:**
   - Once sent, cannot be undone
   - Make sure all details are correct

## 🎯 **Quick Test Checklist**

Before Sending:
- [ ] Backend is in `production` mode
- [ ] `TATUM_API_KEY_MAINNET` is set
- [ ] Backend restarted and shows "Tatum API configured (MAINNET)"
- [ ] Wallet address copied correctly
- [ ] Network selected correctly on Binance
- [ ] Amount is correct
- [ ] Starting with small test amount ($10-20)

After Sending:
- [ ] Check Binance withdrawal status
- [ ] Wait for network confirmation (5-30 min)
- [ ] Refresh wallet page
- [ ] Check blockchain balance section
- [ ] Verify amount matches
- [ ] Check transaction history
- [ ] Verify on blockchain explorer

## 🚀 **Quick Test Steps**

1. ✅ Set `NODE_ENV=production` in `backend/.env`
2. ✅ Restart backend (should show MAINNET)
3. ✅ Get wallet address from wallet page
4. ✅ Copy address (double-check!)
5. ✅ Go to Binance → Withdraw
6. ✅ Select correct network (Ethereum/Polygon/BSC)
7. ✅ Paste wallet address
8. ✅ Enter small test amount ($10-20)
9. ✅ Confirm withdrawal
10. ✅ Wait for confirmation (5-30 minutes)
11. ✅ Refresh wallet page
12. ✅ Check "Blockchain Balance" section
13. ✅ Verify amount matches

## 📞 **If Something Goes Wrong**

1. **Get Transaction Hash:**
   - From Binance withdrawal history
   - Search on blockchain explorer
   - Verify it reached your address

2. **Check Network:**
   - Verify you selected correct network
   - Check if transaction is on different network

3. **Contact Support:**
   - Provide transaction hash
   - Provide wallet address
   - Provide network used

---

## ✅ **Your System is Ready!**

The system is configured to:
- ✅ Receive real money from Binance
- ✅ Check balances via Tatum API (real-time)
- ✅ Display blockchain balances
- ✅ Show transaction history

**Just make sure:**
1. Backend is in `production` mode
2. Wallet address is correct
3. Network matches on Binance
4. Start with small amount

**Good luck with your test! 🚀**

