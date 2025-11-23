# 🚀 Quick Guide: Test Real Money from Binance

## ⚡ **5-Minute Setup for Real Money Test**

### **Step 1: Set Production Mode**

Edit `backend/.env`:
```env
NODE_ENV=production
TATUM_API_KEY_MAINNET=your_mainnet_key_here
```

Restart backend:
```bash
cd backend
npm start
```

**Look for:** `✅ Tatum API configured (MAINNET)`

### **Step 2: Get Your Wallet Address**

1. Go to: http://localhost:3000/wallet
2. Login to your account
3. Copy your wallet address (starts with `0x...`)

### **Step 3: Transfer from Binance**

1. **Binance → Wallet → Withdraw**
2. **Select Currency:** USDT (or ETH/MATIC/BNB)
3. **Select Network:** 
   - **Ethereum** → Choose "Ethereum (ERC20)"
   - **Polygon** → Choose "Polygon"
   - **BSC** → Choose "BSC (BEP20)"
4. **Paste Your Wallet Address**
5. **Enter Amount:** Start with $10-20
6. **Confirm**

### **Step 4: Check Balance**

**Option 1: Wallet Page**
- Go to: http://localhost:3000/wallet
- Select correct network
- Click "Refresh"
- Check "Blockchain Balance" section

**Option 2: Test Script**
```bash
cd backend
node src/scripts/testRealMoneyBalance.js YOUR_WALLET_ADDRESS ethereum
```

**Option 3: Blockchain Explorer**
- Ethereum: https://etherscan.io/address/YOUR_ADDRESS
- Polygon: https://polygonscan.com/address/YOUR_ADDRESS
- BSC: https://bscscan.com/address/YOUR_ADDRESS

## ⏱️ **Timeline**

- Binance processing: 5-30 minutes
- Network confirmation: 1-5 minutes
- Balance appears: Within 1-2 minutes after confirmation

## ✅ **What You'll See**

On wallet page:
```
Blockchain Balance:
  Native: 0.001 ETH
  USDT: 10.00 USDT
```

## ⚠️ **CRITICAL**

1. **Network MUST match!** (Ethereum → Ethereum, etc.)
2. **Address MUST be correct!** (Double-check!)
3. **Start small!** ($10-20 first)

---

**Your system is ready! Just add Tatum MAINNET key and test! 🎉**

