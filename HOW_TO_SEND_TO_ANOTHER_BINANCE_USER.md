# How to Send Funds to Another Binance User

## 🎯 **Overview**

You can send funds from your wallet to any Binance user's deposit address. The process is the same as sending to your own Binance address - you just need the recipient's Binance deposit address.

## 📋 **Step-by-Step Guide**

### **Step 1: Get the Recipient's Binance Deposit Address**

Ask the recipient to provide their Binance deposit address:

1. **Recipient should:**
   - Login to Binance
   - Go to: Wallet → Fiat and Spot → Deposit
   - Select the currency they want to receive (USDT, ETH, MATIC, BNB, etc.)
   - Select the network (Ethereum, Polygon, BSC)
   - Click "Copy" to copy their deposit address
   - Share the address with you

2. **Important Information to Get:**
   - ✅ Deposit address (starts with `0x...`)
   - ✅ Network (Ethereum/Polygon/BSC)
   - ✅ Currency (USDT, ETH, MATIC, BNB)

### **Step 2: Verify the Address**

Before sending, verify:
- ✅ Address format is correct (42 characters, starts with `0x`)
- ✅ Network matches (Ethereum → Ethereum, Polygon → Polygon, BSC → BSC)
- ✅ Currency matches (USDT → USDT, ETH → ETH, etc.)

### **Step 3: Check Your Balance**

1. **Go to Wallet Page:**
   - http://localhost:3000/wallet

2. **Check Blockchain Balance:**
   - Make sure you have enough funds
   - For USDT: You need USDT balance + native currency for gas
   - For native currency: You need amount + gas fees

### **Step 4: Send the Transaction**

#### **Method 1: Using API (Recommended)**

```bash
# 1. Login first to get token
curl -X POST http://localhost:5000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"login":"your_email","password":"your_password"}'

# 2. Send to recipient's Binance address
curl -X POST http://localhost:5000/api/v1/wallet/send-blockchain \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "toAddress": "RECIPIENT_BINANCE_DEPOSIT_ADDRESS",
    "amount": 10.0,
    "network": "polygon",
    "currency": "usdt",
    "password": "your_password"
  }'
```

#### **Method 2: Using Frontend (If Available)**

The frontend withdraw page can be used - just paste the recipient's Binance address instead of your own.

### **Step 5: Share Transaction Details**

After sending, share with the recipient:
- ✅ Transaction hash (txHash)
- ✅ Network used
- ✅ Amount sent
- ✅ Explorer link (so they can track it)

## 📝 **Example: Sending 50 USDT to Another Binance User**

### **Scenario:**
- Recipient: John (Binance user)
- Amount: 50 USDT
- Network: Polygon (cheaper gas fees)
- Your wallet: Has 50 USDT + 0.01 MATIC for gas

### **Step 1: Get John's Binance Deposit Address**

John provides:
- Address: `0x8ba1f109551bD432803012645Hac136c22C929C`
- Network: Polygon
- Currency: USDT

### **Step 2: Send Transaction**

```bash
curl -X POST http://localhost:5000/api/v1/wallet/send-blockchain \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "toAddress": "0x8ba1f109551bD432803012645Hac136c22C929C",
    "amount": 50.0,
    "network": "polygon",
    "currency": "usdt",
    "password": "your_password"
  }'
```

### **Step 3: Response**

```json
{
  "success": true,
  "message": "Transaction sent successfully!",
  "data": {
    "txHash": "0x1234567890abcdef...",
    "from": "your_wallet_address",
    "to": "0x8ba1f109551bD432803012645Hac136c22C929C",
    "amount": 50.0,
    "currency": "USDT",
    "network": "polygon",
    "explorerUrl": "https://polygonscan.com/tx/0x1234567890abcdef..."
  }
}
```

### **Step 4: Share with John**

Send John:
- Transaction Hash: `0x1234567890abcdef...`
- Explorer Link: https://polygonscan.com/tx/0x1234567890abcdef...
- Amount: 50 USDT
- Network: Polygon

John can then:
1. Check the transaction on PolygonScan
2. See it in Binance → Deposit History (within 5-30 minutes)
3. Confirm receipt when it shows "Completed" in Binance

## ⚠️ **IMPORTANT WARNINGS**

### **1. Network Must Match!**
- **Ethereum address → Ethereum network ONLY**
- **Polygon address → Polygon network ONLY**
- **BSC address → BSC network ONLY**
- **Wrong network = PERMANENT LOSS!**

### **2. Address Must Be Correct!**
- Double-check the recipient's address
- Verify first 4 and last 4 characters
- Use copy button, don't type manually
- **One wrong character = funds lost forever!**

### **3. Gas Fees**
- **For USDT:** You need USDT balance + native currency for gas
- **For Native Currency:** You need amount + gas fees
- **Recommended:** Keep some native currency for future transactions

### **4. Minimum Amounts**
- Minimum: 0.0001 (native) or 1 USDT
- Recommended: Send at least $10 worth to cover gas fees

## 🔍 **Verification Checklist**

Before sending:
- [ ] Recipient's address is correct (double-check!)
- [ ] Network matches (Ethereum/Polygon/BSC)
- [ ] Currency matches (USDT/USDT, ETH/ETH, etc.)
- [ ] You have enough balance (amount + gas)
- [ ] You have your password ready
- [ ] Amount is correct
- [ ] You've verified the address format

After sending:
- [ ] Transaction hash received
- [ ] Transaction appears on blockchain explorer
- [ ] Share details with recipient
- [ ] Recipient can track on their Binance account

## 📊 **Different Scenarios**

### **Scenario 1: Send USDT to Another User**

```json
{
  "toAddress": "RECIPIENT_BINANCE_USDT_ADDRESS",
  "amount": 100.0,
  "network": "polygon",
  "currency": "usdt",
  "password": "your_password"
}
```

**Requirements:**
- ✅ 100 USDT in your wallet
- ✅ At least 0.01 MATIC for gas (if Polygon)

### **Scenario 2: Send ETH to Another User**

```json
{
  "toAddress": "RECIPIENT_BINANCE_ETH_ADDRESS",
  "amount": 0.1,
  "network": "ethereum",
  "currency": "native",
  "password": "your_password"
}
```

**Requirements:**
- ✅ 0.1 ETH + ~0.001 ETH for gas in your wallet

### **Scenario 3: Send BNB to Another User**

```json
{
  "toAddress": "RECIPIENT_BINANCE_BNB_ADDRESS",
  "amount": 0.5,
  "network": "bsc",
  "currency": "native",
  "password": "your_password"
}
```

**Requirements:**
- ✅ 0.5 BNB + ~0.0005 BNB for gas in your wallet

## 🛡️ **Security Tips**

1. **Verify Address:**
   - Always double-check the recipient's address
   - Use copy-paste, don't type manually
   - Verify first and last 4 characters

2. **Start Small:**
   - For first transaction with new recipient, send small amount
   - Verify it arrives correctly
   - Then send larger amounts

3. **Keep Records:**
   - Save transaction hashes
   - Keep explorer links
   - Document recipient addresses

4. **Network Verification:**
   - Always confirm network with recipient
   - Make sure network matches on both sides

## 🐛 **Troubleshooting**

### **"Insufficient balance" Error:**
- Check your blockchain balance
- Make sure you have enough for amount + gas
- For USDT: You need USDT + native currency for gas

### **"Invalid address" Error:**
- Verify address format (42 characters, starts with 0x)
- Make sure no extra spaces or characters
- Check if address is for correct network

### **Transaction Failed:**
- Check transaction hash on blockchain explorer
- Verify you have enough gas fees
- Make sure network matches
- Check if recipient's address is correct

### **Recipient Not Receiving:**
- Check transaction status on blockchain explorer
- Verify transaction reached recipient's address
- Ask recipient to check Binance deposit history
- Confirm network matches on both sides

## 📞 **What to Share with Recipient**

After sending, provide:
1. **Transaction Hash:** `0x...`
2. **Explorer Link:** So they can track it
3. **Amount:** Exact amount sent
4. **Currency:** USDT, ETH, MATIC, BNB
5. **Network:** Ethereum, Polygon, BSC
6. **Expected Time:** 5-30 minutes for Binance to process

## ✅ **Quick Reference**

**API Endpoint:**
```
POST /api/v1/wallet/send-blockchain
```

**Required Fields:**
- `toAddress`: Recipient's Binance deposit address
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

You can now send funds to any Binance user. Just make sure:
1. ✅ You have their correct deposit address
2. ✅ Network matches
3. ✅ You have enough balance + gas
4. ✅ Address is verified

**Happy sending! 🎉**

