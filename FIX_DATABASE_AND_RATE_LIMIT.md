# 🔧 Fix Database and Rate Limiting Issues

## Issues Found

1. **❌ Database Error**: `user_wallets` table doesn't exist
   - Error: `EREQUEST` code 208 - Invalid object name
   - The model exists but table wasn't created

2. **❌ Rate Limiting Too Strict**: Wallet operations hitting 429 errors
   - Current limit: 20 requests per 15 minutes
   - Frontend makes multiple requests (ethereum, polygon, bsc, sepolia)
   - Need to increase limit

## Fixes Applied

### 1. Database Table Creation Script

Created: `backend/src/scripts/createUserWalletsTable.js`

This script will:
- Check if `user_wallets` table exists
- Create it if missing
- Add proper indexes and foreign keys

### 2. Rate Limiting Increased

Updated: `backend/src/middleware/rateLimiter.js`

Changed wallet limiter from **20** to **100** requests per 15 minutes.

## How to Fix on VPS

### Step 1: Create Database Table

```bash
cd /var/www/Crypto-Wallet/backend
node src/scripts/createUserWalletsTable.js
```

**Expected output:**
```
🔍 Checking user_wallets table...
📦 Creating user_wallets table...
✅ user_wallets table created successfully
✅ Script completed
```

### Step 2: Restart Backend

```bash
cd /var/www/Crypto-Wallet
pm2 restart crypto-wallet-backend
pm2 logs crypto-wallet-backend --lines 20
```

### Step 3: Verify

```bash
# Check backend logs for errors
pm2 logs crypto-wallet-backend --lines 50

# Test wallet endpoint (should work now)
curl http://localhost:5000/api/v1/wallet/balance?network=ethereum \
  -H "Authorization: Bearer YOUR_TOKEN"
```

## Alternative: Manual SQL

If the script doesn't work, run this SQL directly:

```sql
-- Connect to SQL Server
USE blockdigit_wallet;
GO

-- Create table
CREATE TABLE [user_wallets] (
    [id] INT IDENTITY(1,1) PRIMARY KEY,
    [user_id] INT NOT NULL,
    [network] NVARCHAR(50) NOT NULL DEFAULT 'ethereum',
    [address] NVARCHAR(255) NOT NULL,
    [encrypted_private_key] NTEXT NOT NULL,
    [is_primary] BIT NOT NULL DEFAULT 1,
    [created_at] DATETIME2 NOT NULL DEFAULT GETDATE(),
    [updated_at] DATETIME2 NOT NULL DEFAULT GETDATE(),
    CONSTRAINT [FK_user_wallets_users] FOREIGN KEY ([user_id]) REFERENCES [users]([id]) ON DELETE CASCADE,
    CONSTRAINT [UQ_user_wallets_address] UNIQUE ([address]),
    CONSTRAINT [UQ_user_wallets_user_network] UNIQUE ([user_id], [network])
);
GO

-- Create indexes
CREATE INDEX [IX_user_wallets_user_id] ON [user_wallets]([user_id]);
CREATE INDEX [IX_user_wallets_network] ON [user_wallets]([network]);
GO
```

## Rate Limiting Changes

The wallet rate limiter has been increased:
- **Before**: 20 requests per 15 minutes
- **After**: 100 requests per 15 minutes

This allows the frontend to:
- Check balances for multiple networks (ethereum, polygon, bsc, sepolia)
- Make multiple requests without hitting limits
- Still provides protection against abuse

## Verification Checklist

After applying fixes:

- [ ] `user_wallets` table exists in database
- [ ] Backend starts without database errors
- [ ] Wallet balance endpoints work (no 500 errors)
- [ ] Rate limiting allows multiple requests (no 429 errors)
- [ ] Frontend can load wallet data successfully

## Expected Results

### Before Fix:
```
[ERROR] Failed to retrieve balance
[ERROR] Too many wallet operations. Please try again after 15 minutes.
```

### After Fix:
```
✅ Wallet balance retrieved successfully
✅ Multiple network requests work
✅ No rate limit errors
```

---

**Status**: ✅ Fixes Ready  
**Next**: Run the database script on VPS

