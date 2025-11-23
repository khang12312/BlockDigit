# Real Money Transfer Testing Guide

## Overview
Your Crypto Wallet supports real money transfers via **NOWPayments** for deposits and withdrawals. This guide explains how to test the complete payment flow.

---

## 1. DEPOSIT FLOW (User deposits money into wallet)

### Step 1: Create a Test User Account
```bash
POST http://localhost:5000/api/v1/auth/register
Content-Type: application/json

{
  "username": "testuser",
  "email": "test@example.com",
  "password": "Test@1234",
  "referral_code": "OPTIONAL_REF_CODE"
}
```

**Response:**
```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "id": 1,
    "username": "testuser",
    "email": "test@example.com",
    "balance": 0
  }
}
```

### Step 2: Login to Get JWT Token
```bash
POST http://localhost:5000/api/v1/auth/login
Content-Type: application/json

{
  "email": "test@example.com",
  "password": "Test@1234"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "user": { "id": 1, "username": "testuser", "balance": 0 },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refreshToken": "..."
  }
}
```

**Save the token** — you'll need it for authenticated requests.

### Step 3: Create a Deposit Payment
```bash
POST http://localhost:5000/api/v1/payments/deposit
Authorization: Bearer YOUR_JWT_TOKEN
Content-Type: application/json

{
  "amount": 50,
  "currency": "USDT"
}
```

**Response (Development - Mock):**
```json
{
  "success": true,
  "message": "Deposit payment created successfully",
  "data": {
    "paymentId": "MOCK-1731595200000",
    "orderId": "DEP-1-1731595200000",
    "amount": 50,
    "currency": "USDT",
    "payAddress": "0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb0",
    "status": "waiting",
    "expirationEstimateDate": "2025-11-14T21:07:00.000Z"
  }
}
```

**Response (Production - Real NOWPayments):**
```json
{
  "success": true,
  "message": "Deposit payment created successfully",
  "data": {
    "paymentId": "REAL_PAYMENT_ID_FROM_NOWPAYMENTS",
    "orderId": "DEP-1-1731595200000",
    "amount": 50,
    "currency": "USDT",
    "payAddress": "REAL_TRON_ADDRESS_FROM_NOWPAYMENTS",
    "status": "waiting",
    "expirationEstimateDate": "2025-11-14T21:07:00.000Z"
  }
}
```

### Step 4: Send Crypto to the Payment Address

**For Development (Mock):**
- No real payment needed
- Balance updates automatically in mock mode
- Useful for UI/UX testing

**For Production (Real Money):**

1. **Get a Crypto Wallet** (if you don't have one):
   - MetaMask (browser extension)
   - Trust Wallet (mobile)
   - Coinbase Wallet
   - Any wallet that supports USDT on TRON network

2. **Get USDT Tokens**:
   - Buy USDT from Coinbase, Kraken, Binance, etc.
   - Or swap other crypto for USDT
   - Minimum: $19 USD (NOWPayments requirement)

3. **Send USDT to the Payment Address**:
   - Network: **TRON (TRC20)** (lowest fees)
   - Recipient: `payAddress` from step 3 response
   - Amount: Exactly the amount you specified (e.g., $50)
   - Wait for blockchain confirmation (usually 1-5 minutes)

4. **Monitor Payment Status**:
```bash
GET http://localhost:5000/api/v1/payments/payment/PAYMENT_ID
Authorization: Bearer YOUR_JWT_TOKEN
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "PAYMENT_ID",
    "status": "finished",
    "amount": 50,
    "currency": "USDT",
    "confirmations": 20
  }
}
```

### Step 5: Verify Balance Updated
```bash
GET http://localhost:5000/api/v1/auth/profile
Authorization: Bearer YOUR_JWT_TOKEN
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "username": "testuser",
    "email": "test@example.com",
    "balance": 50,
    "total_earnings": 0
  }
}
```

---

## 2. WITHDRAWAL FLOW (User withdraws money from wallet)

### Step 1: Create a Withdrawal Request
```bash
POST http://localhost:5000/api/v1/withdrawals/request
Authorization: Bearer YOUR_JWT_TOKEN
Content-Type: application/json

{
  "amount": 25,
  "currency": "USDT",
  "wallet_address": "YOUR_TRON_WALLET_ADDRESS",
  "network": "TRON"
}
```

**Requirements:**
- Amount must be ≤ your current balance
- Minimum withdrawal: $10 USD
- KYC must be approved (kyc_status = 'approved')
- Valid TRON wallet address (starts with T)

**Response:**
```json
{
  "success": true,
  "message": "Withdrawal request submitted successfully",
  "data": {
    "id": 1,
    "amount": 25,
    "fee": 0.50,
    "net_amount": 24.50,
    "currency": "USDT",
    "wallet_address": "YOUR_TRON_WALLET_ADDRESS",
    "network": "TRON",
    "status": "pending",
    "created_at": "2025-11-14T20:00:00Z"
  }
}
```

### Step 2: Admin Approves Withdrawal (Backend Only)
```bash
# Admin endpoint (requires admin auth)
POST http://localhost:5000/api/v1/admin/withdrawals/approve
Authorization: Bearer ADMIN_JWT_TOKEN
Content-Type: application/json

{
  "withdrawal_id": 1,
  "notes": "Approved for processing"
}
```

### Step 3: Monitor Withdrawal Status
```bash
GET http://localhost:5000/api/v1/withdrawals/1
Authorization: Bearer YOUR_JWT_TOKEN
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "status": "completed",
    "amount": 25,
    "tx_hash": "0x1234567890abcdef...",
    "processed_at": "2025-11-14T20:05:00Z"
  }
}
```

### Step 4: Verify Funds Received
- Check your TRON wallet address
- Transaction should appear within 5-15 minutes
- Verify amount matches (minus fees)

---

## 3. TESTING SCENARIOS

### Scenario A: Development Testing (No Real Money)
**Best for:** UI/UX testing, workflow validation, debugging

```bash
# 1. Set NODE_ENV=development in backend/.env
# 2. Create test user
# 3. Create deposit → receives mock payment address
# 4. Balance updates automatically (no real payment needed)
# 5. Test withdrawal flow with mock data
```

### Scenario B: Testnet Testing (Real Testnet Crypto)
**Best for:** Real blockchain interaction without real money

```bash
# 1. Get testnet USDT from faucet
# 2. Use testnet payment address
# 3. Send testnet USDT
# 4. Verify balance updates
# 5. Test withdrawals to testnet address
```

### Scenario C: Production Testing (Real Money)
**Best for:** Final validation before going live

```bash
# 1. Set NODE_ENV=production
# 2. Use real NOWPayments API keys
# 3. Create real user account
# 4. Deposit real USDT (minimum $19)
# 5. Verify balance updates
# 6. Test withdrawal to your real wallet
```

---

## 4. PAYMENT SERVICE CONFIGURATION

### Current Status
- **Backend:** Payment service is stubbed (placeholder)
- **NOWPayments Integration:** Not yet implemented
- **Development Mode:** Uses mock payment addresses
- **Production Mode:** Requires NOWPayments API key

### To Enable Real Payments

1. **Get NOWPayments API Key:**
   - Visit: https://nowpayments.io
   - Sign up for account
   - Generate API key
   - Add to backend/.env:
     ```
     NOWPAYMENTS_API_KEY=your_api_key_here
     NOWPAYMENTS_IPN_SECRET=your_ipn_secret_here
     ```

2. **Implement Payment Service:**
   - File: `backend/src/services/payment.js`
   - Implement `createPayment()` method
   - Implement `createPayout()` method
   - Implement `verifyIPNSignature()` method

3. **Test IPN Webhook:**
   - NOWPayments sends payment status updates to:
     ```
     POST http://your-backend/api/v1/payments/ipn
     ```
   - Verify webhook signature
   - Update payment status in database

---

## 5. FEES & LIMITS

| Item | Value |
|------|-------|
| Minimum Deposit | $19 USD |
| Minimum Withdrawal | $10 USD |
| Withdrawal Fee | 2% or $1 (whichever is higher) |
| Deposit Fee | Included in NOWPayments rate |
| Network | TRON (TRC20) - lowest fees |
| Confirmation Time | 1-5 minutes |

---

## 6. TROUBLESHOOTING

### Issue: "Payment service not implemented"
**Solution:** You're in development mode. Either:
- Use mock payments (automatic)
- Implement NOWPayments integration
- Set NODE_ENV=production (requires API key)

### Issue: "Minimum deposit amount is $19"
**Solution:** Increase amount to at least $19 USD

### Issue: "KYC verification required"
**Solution:** 
- Update user KYC status in database:
  ```sql
  UPDATE users SET kyc_status = 'approved' WHERE id = 1;
  ```
- Or implement KYC verification flow

### Issue: "Insufficient balance"
**Solution:** 
- Deposit more funds first
- Or reduce withdrawal amount

### Issue: "Invalid wallet address"
**Solution:**
- Verify TRON address format (starts with T)
- Use a valid TRON wallet address
- Avoid ERC20 addresses (start with 0x)

---

## 7. SECURITY BEST PRACTICES

✅ **DO:**
- Use HTTPS in production
- Store API keys in environment variables
- Verify IPN signatures
- Implement rate limiting (already enabled)
- Log all payment transactions
- Use strong JWT secrets

❌ **DON'T:**
- Commit API keys to Git
- Use test keys in production
- Store private keys in database (use encrypted storage)
- Skip KYC verification
- Allow unlimited withdrawal amounts

---

## 8. NEXT STEPS

1. **For Development:**
   - Use mock payments (already working)
   - Test UI/UX flows
   - Validate database updates

2. **For Production:**
   - Get NOWPayments API key
   - Implement payment service methods
   - Test with real testnet crypto first
   - Then test with small real amounts ($20-50)
   - Monitor IPN webhooks
   - Set up admin approval workflow

3. **Security:**
   - Remove committed secrets from Git
   - Rotate all API keys
   - Add .env files to .gitignore
   - Implement audit logging

---

## 9. USEFUL LINKS

- **NOWPayments Docs:** https://documenter.getpostman.com/view/7907941/S1a32RSP
- **TRON Wallet:** https://www.tronlink.org
- **Testnet Faucet:** https://testnet.tronlink.org/join/getJoinPage
- **USDT Info:** https://tether.to
- **Your Backend:** http://localhost:5000
- **Your Frontend:** http://localhost:3000

---

## 10. QUICK START CHECKLIST

- [ ] Backend running: `npm run dev`
- [ ] Frontend running: `npm run dev`
- [ ] Database connected
- [ ] Tatum API key verified ✅
- [ ] Test user created
- [ ] JWT token obtained
- [ ] Deposit endpoint tested
- [ ] Balance updated
- [ ] Withdrawal endpoint tested
- [ ] KYC status approved
- [ ] Ready for real money testing

---

**Last Updated:** Nov 14, 2025
**Status:** Development mode with mock payments
**Next:** Implement NOWPayments integration for production
