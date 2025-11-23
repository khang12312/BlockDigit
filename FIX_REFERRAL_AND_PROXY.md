# 🔧 Fix Referral Registration & Proxy Issues

## Issues Found

### 1. ❌ Registration Error - Referral Code Type Mismatch
**Error**: `Conversion failed when converting the nvarchar value 'PE6SPZ6A' to data type int.`

**Problem**: 
- `referred_by` field expects a user ID (integer)
- Code was passing referral code string ('PE6SPZ6A') directly
- Database column `referred_by` is INT, not VARCHAR

**Fix Applied**: Changed to use `referrer.id` instead of `referralCode`

### 2. ⚠️ Rate Limiting Warning - Trust Proxy
**Error**: `The 'X-Forwarded-For' header is set but the Express 'trust proxy' setting is false`

**Problem**: 
- Server is behind a proxy/load balancer
- Express rate limiting needs `trust proxy` enabled
- Without it, rate limiting may not work correctly

**Fix Applied**: Added `app.set('trust proxy', true)` in server.js

### 3. ⚠️ Mining Status Error
**Error**: SQL query failing on `user_mining` table

**Status**: Investigating - may be database schema mismatch

---

## Fixes Applied

### ✅ Fix 1: Registration Referral Code

**File**: `backend/src/routes/auth.js`

**Changed**:
```javascript
// BEFORE (WRONG):
referred_by: referralCode || null,  // ❌ String value

// AFTER (CORRECT):
referred_by: referrer ? referrer.id : null,  // ✅ Integer user ID
```

### ✅ Fix 2: Trust Proxy Setting

**File**: `backend/src/server.js`

**Added**:
```javascript
const app = express();

// Trust proxy (required for rate limiting behind reverse proxy/load balancer)
app.set('trust proxy', true);
```

---

## Next Steps on VPS

### 1. Restart Backend
```bash
cd /var/www/Crypto-Wallet
pm2 restart crypto-wallet-backend
pm2 logs crypto-wallet-backend --lines 30
```

### 2. Test Registration
Try registering a new user with a referral code - should work now.

### 3. Check Mining Error
The mining status error might be a database schema issue. Check if `user_mining` table has all required columns.

---

## Expected Results

### Before Fix:
```
❌ Registration fails: Conversion failed when converting 'PE6SPZ6A' to int
⚠️  Rate limiting warning about X-Forwarded-For
❌ Mining status returns 500 error
```

### After Fix:
```
✅ Registration works with referral codes
✅ No rate limiting warnings
⚠️  Mining status - may need database fix
```

---

## Verification

After restarting backend:

1. **Test Registration**:
   ```bash
   curl -X POST http://localhost:5000/api/v1/auth/register \
     -H "Content-Type: application/json" \
     -d '{
       "email": "test@example.com",
       "username": "testuser",
       "password": "Test123!@#",
       "firstName": "Test",
       "lastName": "User",
       "referralCode": "VALIDCODE"
     }'
   ```

2. **Check Logs**:
   ```bash
   pm2 logs crypto-wallet-backend --lines 50 | grep -i "referral\|proxy\|mining"
   ```

---

**Status**: ✅ Fixes Applied  
**Next**: Restart backend and test

