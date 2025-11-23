# Real Money Test Guide - Receiving Funds from Binance

## ⚠️ **IMPORTANT: Real Money Test**

You're about to test with **REAL MONEY**. Make sure you:
- ✅ Have tested on testnet first
- ✅ Verified wallet address is correct
- ✅ Understand this is irreversible
- ✅ Start with small amounts

## 🔧 **Step 1: Configure for Mainnet (Real Money)**

### **Backend Configuration:**

Edit `backend/.env`:
```env
# Set to production for REAL MONEY
NODE_ENV=production

# Use MAINNET key (REAL MONEY)
TATUM_API_KEY_MAINNET=your_mainnet_key_here
TATUM_API_KEY_TESTNET=your_testnet_key_here  # Keep for testing
TATUM_BASE_URL=https://api.tatum.io/v3
```

### **Restart Backend:**

```bash
cd backend
# Stop current server (Ctrl+C)
npm start
```

**Look for:**
```
✅ Tatum API configured (MAINNET): t-...
✅ Tatum RPC Gateway: Ready for all networks
```

## 📍 **Step 2: Get Your Wallet Address**

### **Method 1: From Frontend**

1. Start frontend:
   ```bash
   cd frontend
   npm run dev
   ```

2. Login to your account
3. Go to Wallet page: http://localhost:3000/wallet
4. Copy your wallet address (starts with `0x...`)

### **Method 2: From Backend API**

```bash
# Login first to get token, then:
curl -X GET http://localhost:5000/api/v1/wallet/balance \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json"
```

Response will show:
```json
{
  "success": true,
  "data": {
    "walletAddress": "0x...",
    "network": "ethereum"
  }
}
```

## 💰 **Step 3: Transfer from Binance**

### **Important Network Selection:**

**Choose the correct network on Binance:**
- **Ethereum (ERC20)** → Use Ethereum network
- **Polygon** → Use Polygon network  
- **BSC (BEP20)** → Use BSC network

### **Steps on Binance:**

1. **Login to Binance**
2. **Go to Wallet → Withdraw**
3. **Select Currency:**
   - USDT (for USDT)
   - ETH (for Ethereum)
   - MATIC (for Polygon)
   - BNB (for BSC)
4. **Select Network:**
   - **Ethereum** → Choose "Ethereum (ERC20)"
   - **Polygon** → Choose "Polygon"
   - **BSC** → Choose "BSC (BEP20)"
5. **Enter Your Wallet Address:**
   - Copy from wallet page
   - **Double-check the address!**
   - First 4 and last 4 characters should match
6. **Enter Amount:**
   - Start with small amount (e.g., $10-20)
   - Verify amount is correct
7. **Confirm Withdrawal:**
   - Review all details
   - Confirm transaction

## 🔍 **Step 4: Check if Funds Received**

### **Method 1: Check on Wallet Page**

1. Go to: http://localhost:3000/wallet
2. Select the correct network (Ethereum/Polygon/BSC)
3. Click **Refresh** button
4. Check **Blockchain Balance** section
5. Balance should update automatically

### **Method 2: Check via API**

```bash
# Get balance for specific network
curl -X GET "http://localhost:5000/api/v1/wallet/balance?network=ethereum" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### **Method 3: Check on Blockchain Explorer**

**Ethereum:**
- https://etherscan.io/address/YOUR_ADDRESS

**Polygon:**
- https://polygonscan.com/address/YOUR_ADDRESS

**BSC:**
- https://bscscan.com/address/YOUR_ADDRESS

## ⏱️ **Expected Timeline**

- **Binance Processing:** 5-30 minutes
- **Network Confirmation:** 
  - Ethereum: 1-5 minutes
  - Polygon: 1-2 minutes
  - BSC: 1-3 minutes
- **Balance Update:** Should appear within 1-2 minutes after confirmation

## 🔄 **How Balance Updates Work**

1. **Tatum API checks balance:**
   - Endpoint: `/blockchain/account/balance/{chain}/{address}`
   - Checks every time you refresh wallet page
   - Real-time balance from blockchain

2. **Balance Display:**
   - Shows in "Blockchain Balance" section
   - Native currency (ETH/MATIC/BNB)
   - USDT token balance (if applicable)

3. **Transaction History:**
   - Incoming transactions appear in transaction history
   - Shows as "receive" or "deposit" type

## ✅ **Verification Checklist**

Before sending:
- [ ] Backend is in `production` mode
- [ ] `TATUM_API_KEY_MAINNET` is set
- [ ] Wallet address copied correctly
- [ ] Network matches (Ethereum/Polygon/BSC)
- [ ] Amount is correct
- [ ] Starting with small test amount

After sending:
- [ ] Check Binance withdrawal status
- [ ] Wait for network confirmation
- [ ] Refresh wallet page
- [ ] Check blockchain balance section
- [ ] Verify amount matches
- [ ] Check transaction history

## 🐛 **Troubleshooting**

### **Balance Not Showing:**

1. **Check Network Match:**
   - Make sure you selected correct network on Binance
   - Ethereum address → Ethereum network
   - Polygon address → Polygon network
   - BSC address → BSC network

2. **Wait for Confirmation:**
   - Transaction needs blockchain confirmation
   - Check transaction on blockchain explorer
   - Wait 1-5 minutes after confirmation

3. **Refresh Balance:**
   - Click refresh button on wallet page
   - Or wait for auto-refresh (every 60 seconds)

4. **Check Tatum API:**
   ```bash
   cd backend
   node src/scripts/verifyTatumConfiguration.js
   ```

### **Transaction Not Found:**

1. **Verify Address:**
   - Double-check wallet address
   - Compare first/last 4 characters
   - Make sure no typos

2. **Check Network:**
   - Wrong network = funds lost!
   - Verify network on blockchain explorer
   - Check transaction hash on Binance

3. **Check Transaction Hash:**
   - Get transaction hash from Binance
   - Search on blockchain explorer
   - Verify it reached your address

## 📊 **What to Expect**

### **On Wallet Page:**

```
Blockchain Balance:
  Network: ethereum
  Wallet Address: 0x...
  
  Native Balance:
    Balance: 0.001 ETH
    Symbol: ETH
  
  USDT Balance:
    Balance: 10.00 USDT
    Symbol: USDT
```

### **In Transaction History:**

```
Type: receive
Amount: +10.00 USDT
Status: completed
From: Binance address
To: Your address
Date: [timestamp]
```

## 🎯 **Test Steps Summary**

1. ✅ Set `NODE_ENV=production` in backend/.env
2. ✅ Restart backend
3. ✅ Get wallet address from wallet page
4. ✅ Copy address (double-check!)
5. ✅ Go to Binance → Withdraw
6. ✅ Select correct network
7. ✅ Paste wallet address
8. ✅ Enter small test amount
9. ✅ Confirm withdrawal
10. ✅ Wait for confirmation (5-30 min)
11. ✅ Refresh wallet page
12. ✅ Check blockchain balance
13. ✅ Verify amount matches

## ⚠️ **Critical Warnings**

1. **Network Must Match:**
   - Ethereum address → Ethereum network ONLY
   - Polygon address → Polygon network ONLY
   - BSC address → BSC network ONLY
   - **Wrong network = PERMANENT LOSS!**

2. **Address Must Be Correct:**
   - Double-check before sending
   - Use copy button, don't type manually
   - Verify first and last 4 characters

3. **Start Small:**
   - Test with $10-20 first
   - Verify everything works
   - Then send larger amounts

4. **Transaction is Irreversible:**
   - Once sent, cannot be undone
   - Make sure all details are correct

## 📞 **If Something Goes Wrong**

1. **Check Transaction Hash:**
   - Get from Binance withdrawal history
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

## ✅ **Ready to Test!**

Your system is configured to:
- ✅ Receive real money
- ✅ Check balances via Tatum API
- ✅ Display blockchain balances
- ✅ Show transaction history

**Just make sure:**
1. Backend is in `production` mode
2. Wallet address is correct
3. Network matches on Binance
4. Start with small amount

**Good luck with your test! 🚀**

