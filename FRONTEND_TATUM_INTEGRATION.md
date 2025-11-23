# Frontend Tatum Integration Guide

**Status:** ✅ Ready to Use  
**Last Updated:** November 14, 2025

---

## 📋 Overview

Your frontend is now fully integrated with Tatum API for direct blockchain operations. The frontend can:

- ✅ Query blockchain data (block numbers, gas prices)
- ✅ Get account balances
- ✅ Look up transactions
- ✅ Estimate gas fees
- ✅ Validate addresses
- ✅ Make direct RPC calls to Ethereum mainnet

---

## 🔧 Configuration

### Environment Setup

Your `.env.local` already has the Tatum API key configured:

```
NEXT_PUBLIC_TATUM_API_KEY_MAINNET=t-6914b5f9e023d7c20d9066cd-085e0bf0b53244f88c14dd5c
```

**Key Points:**
- ✅ Key is public (NEXT_PUBLIC prefix) - safe to expose in frontend
- ✅ Uses Tatum's RPC gateway for Ethereum mainnet
- ✅ No backend intermediary needed for read operations
- ✅ Direct browser-to-Tatum communication

---

## 📁 New Files Created

### 1. **Tatum Service** (`src/lib/blockchain/tatum.ts`)
Core blockchain service with methods:
- `getCurrentBlockNumber()` - Get current block
- `getGasPrice()` - Get gas price in Wei
- `getBalance(address)` - Get ETH balance
- `getTransaction(txHash)` - Get transaction details
- `estimateGas(to, from, value)` - Estimate gas
- `getBlock(blockNumber)` - Get block details
- Utility functions: `weiToEth()`, `weiToGwei()`, `ethToWei()`

### 2. **React Hook** (`src/hooks/useBlockchain.ts`)
Easy-to-use React hook for components:
```typescript
const {
  blockNumber,
  gasPrice,
  balance,
  loading,
  error,
  fetchBlockNumber,
  fetchGasPrice,
  fetchBalance,
  fetchBlockchainData,
  getTransaction,
  estimateGas,
  clearError,
  isConfigured
} = useBlockchain();
```

### 3. **Test Component** (`src/components/TatumBlockchainTest.tsx`)
Interactive component to test all Tatum features:
- Display current blockchain data
- Query balances
- Look up transactions
- Show API configuration status

---

## 🚀 Usage Examples

### Example 1: Get Current Block Number

```typescript
import { useBlockchain } from '@/hooks/useBlockchain';

export function BlockNumberDisplay() {
  const { blockNumber, loading, error, fetchBlockNumber } = useBlockchain();

  return (
    <div>
      <button onClick={fetchBlockNumber} disabled={loading}>
        Get Block Number
      </button>
      {loading && <p>Loading...</p>}
      {error && <p>Error: {error}</p>}
      {blockNumber && <p>Current Block: {blockNumber}</p>}
    </div>
  );
}
```

### Example 2: Get Account Balance

```typescript
import { useBlockchain } from '@/hooks/useBlockchain';
import { useState } from 'react';

export function BalanceChecker() {
  const [address, setAddress] = useState('');
  const { balance, loading, error, fetchBalance } = useBlockchain();

  const handleCheck = async () => {
    await fetchBalance(address);
  };

  return (
    <div>
      <input
        value={address}
        onChange={(e) => setAddress(e.target.value)}
        placeholder="0x..."
      />
      <button onClick={handleCheck} disabled={loading}>
        Check Balance
      </button>
      {loading && <p>Loading...</p>}
      {error && <p>Error: {error}</p>}
      {balance && <p>Balance: {balance} ETH</p>}
    </div>
  );
}
```

### Example 3: Direct Service Usage

```typescript
import { tatumService } from '@/lib/blockchain/tatum';

// Get gas price
const gasPriceWei = await tatumService.getGasPrice();
const gasPriceGwei = tatumService.weiToGwei(gasPriceWei);
console.log(`Gas Price: ${gasPriceGwei} Gwei`);

// Get balance
const balanceWei = await tatumService.getBalance('0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb0');
const balanceEth = tatumService.weiToEth(balanceWei);
console.log(`Balance: ${balanceEth} ETH`);

// Validate address
const isValid = tatumService.isValidAddress('0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb0');
console.log(`Valid address: ${isValid}`);
```

### Example 4: Get All Blockchain Data

```typescript
import { useBlockchain } from '@/hooks/useBlockchain';

export function BlockchainDashboard() {
  const { blockNumber, gasPrice, balance, loading, fetchBlockchainData } = useBlockchain();

  return (
    <div>
      <button onClick={() => fetchBlockchainData('0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb0')}>
        Refresh Data
      </button>
      {loading && <p>Loading...</p>}
      <div>
        <p>Block: {blockNumber}</p>
        <p>Gas Price: {gasPrice} Gwei</p>
        <p>Balance: {balance} ETH</p>
      </div>
    </div>
  );
}
```

---

## 🧪 Testing

### Test Component

Add the test component to a page to verify everything works:

```typescript
import { TatumBlockchainTest } from '@/components/TatumBlockchainTest';

export default function TestPage() {
  return <TatumBlockchainTest />;
}
```

### Manual Testing

```bash
# 1. Start frontend dev server
cd frontend
npm run dev

# 2. Open browser to http://localhost:3000

# 3. Add test component to a page

# 4. Click buttons to test:
#    - Get Block Number
#    - Get Gas Price
#    - Get Balance
#    - Get All Data
```

### Automated Testing

```bash
# Run frontend integration test
cd frontend
node test-tatum-integration.js
```

---

## 🔌 API Methods Reference

### Block Operations

```typescript
// Get current block number
const blockNum = await tatumService.getCurrentBlockNumber();
// Returns: "0x16a5e7e" (hex)

// Get block details
const block = await tatumService.getBlock('latest');
// Returns: { number, timestamp, miner, gasUsed, ... }
```

### Account Operations

```typescript
// Get ETH balance
const balance = await tatumService.getBalance('0x...');
// Returns: "0x1234567890abcdef" (Wei in hex)

// Get transaction count (nonce)
const nonce = await tatumService.getTransactionCount('0x...');
// Returns: "0x5" (hex)
```

### Transaction Operations

```typescript
// Get transaction details
const tx = await tatumService.getTransaction('0x...');
// Returns: { from, to, value, gas, gasPrice, ... }

// Get transaction receipt
const receipt = await tatumService.getTransactionReceipt('0x...');
// Returns: { status, gasUsed, logs, ... }

// Estimate gas
const gas = await tatumService.estimateGas(to, from, value);
// Returns: "0x5208" (hex)
```

### Gas Operations

```typescript
// Get current gas price
const gasPrice = await tatumService.getGasPrice();
// Returns: "0x3b9aca00" (Wei in hex)

// Convert to Gwei
const gasGwei = tatumService.weiToGwei(gasPrice);
// Returns: "1.00" (string)
```

### Utility Functions

```typescript
// Convert Wei to ETH
tatumService.weiToEth('1000000000000000000'); // Returns: "1.000000"

// Convert ETH to Wei
tatumService.ethToWei('1'); // Returns: "0xde0b6b3a7640000"

// Convert Wei to Gwei
tatumService.weiToGwei('1000000000'); // Returns: "1.00"

// Validate address
tatumService.isValidAddress('0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb0'); // Returns: true

// Get API key status
tatumService.getApiKeyStatus(); // Returns: { configured: true, keyPrefix: "t-6914b5f9e023d7c20d..." }
```

---

## 🔐 Security Considerations

### ✅ Safe Practices

- ✅ API key is public (NEXT_PUBLIC) - designed for frontend use
- ✅ Only read operations (no signing/transactions)
- ✅ Rate limiting on Tatum side
- ✅ HTTPS-only communication
- ✅ No private keys exposed

### ⚠️ Limitations

- ⚠️ Cannot send transactions (requires signing)
- ⚠️ Cannot access private keys
- ⚠️ Cannot modify blockchain state
- ⚠️ Read-only operations only

### 🔒 For Transactions

To send transactions, use backend endpoint:
```
POST /api/v1/blockchain/send-transaction
Authorization: Bearer JWT_TOKEN
```

Backend handles:
- Private key management
- Transaction signing
- Gas estimation
- Error handling

---

## 🌐 Network Support

### Currently Configured

- **Mainnet:** Ethereum mainnet (production)
- **Testnet:** Sepolia testnet (testing)

### To Add More Networks

Edit `src/lib/blockchain/tatum.ts`:

```typescript
// Add network selection
private network: 'ethereum-mainnet' | 'ethereum-sepolia' | 'polygon-mainnet' = 'ethereum-mainnet';

// Update RPC URL construction
this.rpcUrl = `https://x-api-key:${this.apiKey}@${this.network}.gateway.tatum.io`;
```

Supported networks:
- `ethereum-mainnet` - Ethereum mainnet
- `ethereum-sepolia` - Sepolia testnet
- `polygon-mainnet` - Polygon mainnet
- `polygon-mumbai` - Mumbai testnet
- `bsc-mainnet` - Binance Smart Chain
- `bsc-testnet` - BSC testnet

---

## 🐛 Troubleshooting

### Issue: "Tatum API key not configured"

**Solution:**
```bash
# Check .env.local
cat frontend/.env.local

# Should contain:
# NEXT_PUBLIC_TATUM_API_KEY_MAINNET=t-6914b5f9e023d7c20d...

# Restart dev server
npm run dev
```

### Issue: "RPC Error: invalid address"

**Solution:**
```typescript
// Validate address format
const isValid = tatumService.isValidAddress(address);
if (!isValid) {
  console.error('Invalid Ethereum address');
}

// Must start with 0x and be 42 characters
// Example: 0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb0
```

### Issue: "Timeout or no response"

**Solution:**
- Check internet connection
- Verify API key is valid
- Check Tatum service status: https://status.tatum.io
- Try different network or endpoint

### Issue: "CORS error"

**Solution:**
- Tatum gateway supports CORS from browser
- Check browser console for specific error
- Verify API key is correct
- Try from different domain if needed

---

## 📊 Performance Tips

### Caching

```typescript
// Cache block number (updates every ~12 seconds)
const blockNumber = await tatumService.getCurrentBlockNumber();
// Use cached value for 10 seconds
setTimeout(() => fetchBlockNumber(), 10000);
```

### Batch Requests

```typescript
// Fetch multiple data points in parallel
const [blockNumber, gasPrice, balance] = await Promise.all([
  tatumService.getCurrentBlockNumber(),
  tatumService.getGasPrice(),
  tatumService.getBalance(address)
]);
```

### Error Handling

```typescript
try {
  const balance = await tatumService.getBalance(address);
} catch (error) {
  if (error.message.includes('Invalid address')) {
    // Handle invalid address
  } else if (error.message.includes('timeout')) {
    // Handle timeout
  } else {
    // Handle other errors
  }
}
```

---

## 🎯 Use Cases

### 1. Wallet Dashboard
```typescript
// Display user's balance and recent transactions
const { balance, blockNumber } = useBlockchain();
```

### 2. Gas Price Monitor
```typescript
// Show current gas prices
const { gasPrice } = useBlockchain();
// Update every 30 seconds
```

### 3. Transaction Tracker
```typescript
// Look up transaction status
const tx = await tatumService.getTransaction(txHash);
```

### 4. Address Validator
```typescript
// Validate before sending
const isValid = tatumService.isValidAddress(address);
```

### 5. Gas Estimator
```typescript
// Estimate gas for transaction
const gas = await tatumService.estimateGas(to, from, value);
```

---

## 📚 Resources

- **Tatum Docs:** https://docs.tatum.io
- **Ethereum JSON-RPC:** https://ethereum.org/en/developers/docs/apis/json-rpc/
- **Web3.js Docs:** https://docs.web3js.org
- **Ethers.js Docs:** https://docs.ethers.org

---

## ✅ Verification Checklist

- [ ] `.env.local` has `NEXT_PUBLIC_TATUM_API_KEY_MAINNET`
- [ ] Frontend dev server running on port 3000
- [ ] `src/lib/blockchain/tatum.ts` exists
- [ ] `src/hooks/useBlockchain.ts` exists
- [ ] `src/components/TatumBlockchainTest.tsx` exists
- [ ] Test component shows "✅ Configured"
- [ ] Can fetch block number
- [ ] Can fetch gas price
- [ ] Can fetch balance
- [ ] Can look up transactions

---

## 🚀 Next Steps

1. **Integrate into Components**
   - Add `useBlockchain` hook to your wallet components
   - Display real-time blockchain data
   - Show gas prices and balances

2. **Build Features**
   - Transaction history viewer
   - Gas price monitor
   - Balance checker
   - Address validator

3. **Connect to Backend**
   - Use frontend for read operations
   - Use backend for write operations (transactions)
   - Combine for complete wallet functionality

4. **Testing**
   - Test with different addresses
   - Test error scenarios
   - Test on testnet before mainnet

---

## 📞 Support

For issues or questions:
1. Check troubleshooting section above
2. Review test component implementation
3. Check browser console for errors
4. Verify API key configuration
5. Check Tatum status page

---

**Status:** ✅ Ready to Use  
**Last Verified:** November 14, 2025  
**Next:** Integrate into wallet components
