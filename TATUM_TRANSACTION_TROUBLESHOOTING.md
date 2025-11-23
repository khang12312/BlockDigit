# 🔧 Tatum API Transaction Sending - Troubleshooting Guide

## 🎯 Problem
When trying to send crypto from your wallet address to another blockchain address, transactions fail with errors.

## ✅ What Was Fixed

### 1. **Improved Error Handling**
- Added detailed error messages for common issues
- Better logging to identify the exact problem
- Categorized errors (insufficient funds, nonce issues, timeout, etc.)

### 2. **Enhanced Transaction Sending**
- Added balance checks before sending
- Gas estimation before transaction
- Nonce management
- Support for both EIP-1559 and legacy transactions
- Increased timeout from 5s to 30s for transaction sending
- Increased confirmation timeout to 60 seconds

### 3. **Better Provider Fallback**
- Improved fallback provider logic
- Better error messages when Tatum fails
- Clear instructions on configuring fallback providers

## 🔍 Common Error Causes & Solutions

### Error 1: "Tatum API requires a paid plan"
**Cause:** Tatum free tier doesn't support sending transactions (only reading)

**Solution:**
1. **Option A:** Configure fallback RPC providers in `.env`:
   ```env
   # Alchemy (Recommended)
   ALCHEMY_ETH_MAINNET=https://eth-mainnet.g.alchemy.com/v2/YOUR_API_KEY
   ALCHEMY_POLYGON_MAINNET=https://polygon-mainnet.g.alchemy.com/v2/YOUR_API_KEY
   
   # OR Infura
   INFURA_MAINNET_URL=https://mainnet.infura.io/v3/YOUR_PROJECT_ID
   INFURA_POLYGON_URL=https://polygon-mainnet.infura.io/v3/YOUR_PROJECT_ID
   ```

2. **Option B:** Upgrade Tatum plan to support transaction sending

### Error 2: "Insufficient balance"
**Cause:** Not enough funds for amount + gas fees

**Solution:**
- For native currency (ETH/MATIC/BNB): Need amount + gas fees
- For tokens (USDT): Need token amount + native currency for gas
- Check your balance before sending

### Error 3: "Transaction timeout"
**Cause:** Network congestion or provider issues

**Solution:**
- Wait a few minutes and try again
- Check network status (Ethereum/Polygon/BSC)
- Try using a different network (Polygon is usually faster)

### Error 4: "Nonce error"
**Cause:** Multiple transactions sent too quickly

**Solution:**
- Wait 10-30 seconds between transactions
- Check pending transactions on blockchain explorer

### Error 5: "No RPC provider available"
**Cause:** No working RPC provider configured

**Solution:**
1. Check `.env` file has at least one of:
   - `TATUM_API_KEY_MAINNET` or `TATUM_API_KEY_TESTNET`
   - `ALCHEMY_ETH_MAINNET` and/or `ALCHEMY_POLYGON_MAINNET`
   - `INFURA_MAINNET_URL` and/or `INFURA_POLYGON_URL`

2. Restart the backend server after adding providers

## 📋 Testing Transaction Sending

### Step 1: Check Your Balance
```bash
# API call to check balance
GET /api/v1/wallet/balance?network=ethereum
```

### Step 2: Send Test Transaction
```bash
POST /api/v1/wallet/send-blockchain
{
  "toAddress": "0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb0",
  "amount": "0.001",
  "network": "ethereum",
  "currency": "native",
  "password": "your_password"
}
```

### Step 3: Check Error Response
The API now returns detailed error messages:
```json
{
  "success": false,
  "error": "Detailed error message here",
  "errorCode": "ERROR_CODE",
  "errorReason": "Reason if available"
}
```

## 🔧 Configuration Checklist

### Required Environment Variables

#### For Tatum (Primary)
```env
TATUM_API_KEY_MAINNET=your_mainnet_key
# OR for testnet
TATUM_API_KEY_TESTNET=your_testnet_key
```

#### For Alchemy (Fallback - Recommended)
```env
ALCHEMY_ETH_MAINNET=https://eth-mainnet.g.alchemy.com/v2/YOUR_KEY
ALCHEMY_POLYGON_MAINNET=https://polygon-mainnet.g.alchemy.com/v2/YOUR_KEY
```

#### For Infura (Fallback)
```env
INFURA_MAINNET_URL=https://mainnet.infura.io/v3/YOUR_PROJECT_ID
INFURA_POLYGON_URL=https://polygon-mainnet.infura.io/v3/YOUR_PROJECT_ID
```

## 🐛 Debugging Steps

### 1. Check Backend Logs
Look for these log messages:
- `✅ Transaction broadcasted: 0x...` - Transaction sent successfully
- `❌ Send native currency error` - Transaction failed (check error details)
- `⚠️  Skipping Tatum provider` - Tatum failed, using fallback
- `🔄 Trying fallback provider` - Using backup RPC

### 2. Verify Provider Status
Check if providers are working:
```javascript
// In backend console or test script
const blockchainService = require('./src/services/blockchain');
const provider = blockchainService.getProvider('ethereum', false);
console.log('Tatum provider:', provider ? 'Available' : 'Not available');
```

### 3. Test Balance Check First
Before sending, always check balance:
```bash
GET /api/v1/wallet/balance?network=ethereum
```

### 4. Check Transaction on Explorer
If transaction hash is returned but status is unclear:
- Ethereum: https://etherscan.io/tx/{txHash}
- Polygon: https://polygonscan.com/tx/{txHash}
- BSC: https://bscscan.com/tx/{txHash}

## 📝 What Changed in Code

### `backend/src/services/blockchain.js`

1. **`sendNativeCurrency()` improvements:**
   - Balance validation before sending
   - Gas estimation
   - Nonce management
   - Better error messages
   - 60-second confirmation timeout

2. **`sendToken()` improvements:**
   - Token balance check
   - Native currency check for gas
   - Token contract validation
   - Better error messages

3. **`executeWithProvider()` improvements:**
   - 30-second timeout (was 5 seconds)
   - Better fallback logic
   - Detailed error messages
   - Provider failure tracking

## 🚀 Next Steps

1. **Add fallback providers** to `.env` file (Alchemy or Infura)
2. **Restart backend server** after configuration changes
3. **Test with small amounts** first (0.001 ETH or equivalent)
4. **Check logs** for detailed error information
5. **Verify balances** before sending

## 💡 Tips

- **Polygon is faster and cheaper** - Use Polygon for testing
- **Always keep native currency** - You need ETH/MATIC/BNB for gas even when sending tokens
- **Check network status** - Some networks have downtime
- **Use testnet first** - Test on Sepolia/Polygon Mumbai before mainnet

## 📞 Support

If issues persist:
1. Check backend logs for detailed error messages
2. Verify all environment variables are set correctly
3. Test with a different network (Polygon is usually more reliable)
4. Ensure you have sufficient balance for amount + gas

---

**Last Updated:** $(date)
**Version:** 1.0.0

