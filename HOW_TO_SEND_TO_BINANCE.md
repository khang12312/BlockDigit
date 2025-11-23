# How to Send Funds Back to Binance

## 🚀 Quick Guide: Send from Your Wallet to Binance

You've received funds in your wallet and now want to send them back to Binance. Here's how:

## 📋 **Step-by-Step Instructions**

### **Step 1: Get Your Binance Deposit Address**

1. **Login to Binance**
2. **Go to:** Wallet → Fiat and Spot → Deposit
3. **Select Currency:**
   - USDT (if you want to send USDT)
   - ETH (if you want to send Ethereum)
   - MATIC (if you want to send Polygon)
   - BNB (if you want to send BSC)
4. **Select Network:**
   - **IMPORTANT:** Choose the same network you used to receive funds
   - If you received on Ethereum → Choose "Ethereum (ERC20)"
   - If you received on Polygon → Choose "Polygon"
   - If you received on BSC → Choose "BSC (BEP20)"
5. **Copy the Deposit Address:**
   - Click "Copy" button
   - Address format: `0x...` (42 characters)

### **Step 2: Go to Wallet Withdraw Page**

1. **Open your wallet app:**
   - Go to: http://localhost:3000/wallet/withdraw
   - Or click "Withdraw" in the navigation

2. **Check Your Blockchain Balance:**
   - Make sure you have funds in your blockchain wallet
   - Go to: http://localhost:3000/wallet
   - Check "Blockchain Balance" section
   - You should see your native balance (ETH/MATIC/BNB) and USDT balance

### **Step 3: Send Funds**

#### **Option A: Using API (Direct Method)**

```bash
# First, login to get token
curl -X POST http://localhost:5000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"login":"your_email","password":"your_password"}'

# Then send from blockchain wallet
curl -X POST http://localhost:5000/api/v1/wallet/send-blockchain \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "toAddress": "YOUR_BINANCE_DEPOSIT_ADDRESS",
    "amount": 10.0,
    "network": "ethereum",
    "currency": "usdt",
    "password": "your_password"
  }'
```

**Parameters:**
- `toAddress`: Your Binance deposit address
- `amount`: Amount to send (e.g., 10.0 for 10 USDT)
- `network`: `ethereum`, `polygon`, or `bsc`
- `currency`: `native` (for ETH/MATIC/BNB) or `usdt` (for USDT)
- `password`: Your account password (required for security)

#### **Option B: Using Frontend (Coming Soon)**

The frontend withdraw page will be updated to support blockchain sends. For now, use the API method above.

### **Step 4: Verify Transaction**

1. **Check Transaction Hash:**
   - The API will return a `txHash`
   - Copy the transaction hash

2. **View on Blockchain Explorer:**
   - **Ethereum:** https://etherscan.io/tx/YOUR_TX_HASH
   - **Polygon:** https://polygonscan.com/tx/YOUR_TX_HASH
   - **BSC:** https://bscscan.com/tx/YOUR_TX_HASH

3. **Check Binance:**
   - Go to Binance → Deposit History
   - Your deposit should appear within 5-30 minutes
   - Status will show "Processing" then "Completed"

## ⚠️ **IMPORTANT WARNINGS**

### **1. Network Must Match!**
- **Ethereum address → Ethereum network ONLY**
- **Polygon address → Polygon network ONLY**
- **BSC address → BSC network ONLY**
- **Wrong network = PERMANENT LOSS!**

### **2. Address Must Be Correct!**
- Double-check Binance deposit address
- Use copy button, don't type manually
- Verify first 4 and last 4 characters match

### **3. Gas Fees**
- **Native Currency (ETH/MATIC/BNB):**
  - You need enough for amount + gas fees
  - Ethereum: ~$5-20 gas fee
  - Polygon: ~$0.01-0.50 gas fee
  - BSC: ~$0.10-1 gas fee

- **USDT Tokens:**
  - You need USDT balance for the amount
  - Plus native currency for gas fees (at least 0.001 ETH/MATIC/BNB)

### **4. Minimum Amounts**
- Minimum send: 0.0001 (native) or 1 USDT
- Recommended: Send at least $10 worth to cover gas fees

## 📊 **Example: Sending 10 USDT to Binance**

### **Step 1: Get Binance USDT Deposit Address**
- Network: Polygon (cheaper gas)
- Address: `0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb0` (example)

### **Step 2: Check Your Balance**
```bash
# Check if you have:
# - At least 10 USDT on Polygon
# - At least 0.01 MATIC for gas
```

### **Step 3: Send Transaction**
```bash
curl -X POST http://localhost:5000/api/v1/wallet/send-blockchain \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "toAddress": "0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb0",
    "amount": 10.0,
    "network": "polygon",
    "currency": "usdt",
    "password": "your_password"
  }'
```

### **Step 4: Response**
```json
{
  "success": true,
  "message": "Transaction sent successfully!",
  "data": {
    "txHash": "0x...",
    "from": "your_wallet_address",
    "to": "0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb0",
    "amount": 10.0,
    "currency": "USDT",
    "network": "polygon",
    "explorerUrl": "https://polygonscan.com/tx/0x..."
  }
}
```

## 🔍 **Troubleshooting**

### **"Insufficient balance" Error:**
- Check your blockchain balance on wallet page
- Make sure you have enough for amount + gas fees
- For USDT: You need USDT + native currency for gas

### **"Invalid password" Error:**
- Make sure you're using your account password
- Password is required for security

### **"No wallet found" Error:**
- Make sure you have a wallet for the selected network
- Generate a wallet first if needed

### **Transaction Failed:**
- Check transaction hash on blockchain explorer
- Verify you have enough gas fees
- Make sure network matches

## ✅ **Checklist Before Sending**

- [ ] Binance deposit address copied correctly
- [ ] Network matches (Ethereum/Polygon/BSC)
- [ ] You have enough balance (amount + gas)
- [ ] You have your account password ready
- [ ] You're sending to the correct network
- [ ] Amount is correct
- [ ] Currency is correct (native or USDT)

## 🎯 **Quick Reference**

**API Endpoint:**
```
POST /api/v1/wallet/send-blockchain
```

**Required Fields:**
- `toAddress`: Binance deposit address
- `amount`: Amount to send
- `network`: ethereum | polygon | bsc
- `currency`: native | usdt
- `password`: Your account password

**Supported Networks:**
- Ethereum (ERC20)
- Polygon
- BSC (BEP20)

**Supported Currencies:**
- Native: ETH, MATIC, BNB
- Tokens: USDT

---

## 🚀 **Ready to Send!**

Your system is configured to send funds directly from your blockchain wallet to Binance. Just make sure:
1. Network matches
2. Address is correct
3. You have enough balance + gas
4. You have your password

**Good luck! 🎉**

