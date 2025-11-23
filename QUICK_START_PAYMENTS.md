# Quick Start: Real Money Transfer Testing

## 🚀 Start Here

### 1️⃣ Start Backend
```bash
cd backend
npm run dev
```
✅ Runs on http://localhost:5000

### 2️⃣ Create Test User
```bash
curl -X POST http://localhost:5000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "username": "testuser",
    "password": "TestPassword@1234",
    "firstName": "Test",
    "lastName": "User"
  }'
```

**Response:**
```json
{
  "success": true,
  "data": {
    "email": "test@example.com",
    "requiresVerification": true
  }
}
```

### 3️⃣ Login (Get JWT Token)
```bash
curl -X POST http://localhost:5000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "login": "test@example.com",
    "password": "TestPassword@1234"
  }'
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

**Save the token!** You'll need it for all authenticated requests.

### 4️⃣ Create Deposit Payment
```bash
curl -X POST http://localhost:5000/api/v1/payments/deposit \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "amount": 50,
    "currency": "USDT"
  }'
```

**Response:**
```json
{
  "success": true,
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

### 5️⃣ Check Balance
```bash
curl -X GET http://localhost:5000/api/v1/auth/profile \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "username": "testuser",
    "balance": 50,
    "total_earnings": 0
  }
}
```

---

## 💡 Development Mode vs Production Mode

### Development Mode (Current)
- ✅ No real money needed
- ✅ Mock payment addresses
- ✅ Balance updates automatically
- ✅ Perfect for testing UI/UX
- ✅ No API key needed

**Use for:** Testing workflows, UI validation, debugging

### Production Mode
- 💰 Real money required
- 🔗 Real TRON addresses
- ⏳ Wait for blockchain confirmation
- 🔑 Requires NOWPayments API key
- ✅ Real crypto transfers

**Use for:** Final validation, live testing

---

## 🔄 Payment Flow Summary

```
Development Mode:
User → Create Deposit → Get Mock Address → Balance Updates ✅

Production Mode:
User → Create Deposit → Get Real Address → Send USDT → 
Wait 1-5 min → NOWPayments IPN → Balance Updates ✅
```

---

## 📱 For Real Money Testing

### Step 1: Get a Crypto Wallet
- MetaMask (browser extension)
- Trust Wallet (mobile app)
- Coinbase Wallet
- Any TRON-compatible wallet

### Step 2: Get USDT
- Buy from Coinbase, Kraken, Binance
- Minimum: $19 USD
- Network: TRON (TRC20)

### Step 3: Send to Payment Address
- Copy `payAddress` from deposit response
- Send exact amount of USDT
- Network: TRON (TRC20)
- Wait 1-5 minutes

### Step 4: Verify Balance
- Check your wallet balance endpoint
- Should show the deposited amount
- Ready to withdraw or use

---

## 🧪 Run Automated Tests

### Test Tatum API
```bash
cd backend
npm run test:tatum
```

### Test Payment Flow
```bash
cd backend
node src/scripts/testPaymentFlow.js
```

### Test Frontend Integration
```bash
cd frontend
node test-tatum-integration.js
```

---

## 🔑 Important Endpoints

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/auth/register` | POST | Create account |
| `/auth/login` | POST | Get JWT token |
| `/auth/profile` | GET | Check balance |
| `/payments/deposit` | POST | Create deposit |
| `/payments/payment/{id}` | GET | Check payment status |
| `/withdrawals/request` | POST | Request withdrawal |
| `/withdrawals/my-requests` | GET | View withdrawals |

---

## ⚠️ Common Issues

| Issue | Solution |
|-------|----------|
| "Email verification required" | Skip in dev mode or check email |
| "Minimum deposit is $19" | Increase amount to $19+ |
| "KYC verification required" | Update user in database |
| "Invalid TRON address" | Use address starting with 'T' |
| "Payment service not implemented" | You're in dev mode (expected) |

---

## 📚 Full Documentation

- **Detailed Guide:** `TESTING_REAL_MONEY.md`
- **Summary:** `PAYMENT_TESTING_SUMMARY.md`
- **Test Script:** `backend/src/scripts/testPaymentFlow.js`

---

## ✅ Checklist

- [ ] Backend running on port 5000
- [ ] Test user created
- [ ] JWT token obtained
- [ ] Deposit payment created
- [ ] Payment address received
- [ ] Balance checked
- [ ] Ready for real money testing

---

**Status:** ✅ Ready to test  
**Mode:** Development (mock payments)  
**Next:** Get real USDT and test production mode

🚀 **Let's go!**
