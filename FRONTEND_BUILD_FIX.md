# 🔧 Frontend Build Fix - Complete Guide

## Problem

The frontend is crashing with this error:
```
[Error: ENOENT: no such file or directory, open '/var/www/Crypto-Wallet/frontend/.next/prerender-manifest.json']
```

**Root Cause**: The `.next` directory exists but the build is **incomplete** - missing required files.

---

## Quick Fix (Recommended)

Run this on your VPS:

```bash
cd /var/www/Crypto-Wallet

# Stop frontend
pm2 stop crypto-wallet-frontend
pm2 delete crypto-wallet-frontend

# Rebuild frontend
cd frontend
rm -rf .next node_modules/.cache
npm run build

# Verify build
ls -la .next/prerender-manifest.json

# Go back and restart
cd ..
pm2 start ecosystem.config.js
pm2 save
```

---

## Automated Fix Script

Use the provided script:

```bash
cd /var/www/Crypto-Wallet
bash rebuild-frontend.sh
```

Then restart PM2:
```bash
pm2 start ecosystem.config.js
pm2 save
```

---

## Step-by-Step Manual Fix

### 1. Stop Frontend Process
```bash
pm2 stop crypto-wallet-frontend
pm2 delete crypto-wallet-frontend
```

### 2. Clean Old Build
```bash
cd /var/www/Crypto-Wallet/frontend
rm -rf .next
rm -rf node_modules/.cache
rm -rf .swc
```

### 3. Verify Environment
```bash
# Check if .env.local exists
ls -la .env.local

# If missing, create it with production values
cat > .env.local << EOF
NEXT_PUBLIC_API_URL=https://blockdigit.io/api/v1
NEXT_PUBLIC_APP_URL=https://blockdigit.io
NEXT_PUBLIC_FRONTEND_URL=https://blockdigit.io
NEXT_PUBLIC_ALCHEMY_API_KEY=x8AQtrW3XD5lcOERXHKFE
NEXT_PUBLIC_INFURA_PROJECT_ID=d466a74d-d580-4dd6-aa4d-754690396e9f
NEXT_PUBLIC_NOWPAYMENTS_API_KEY=W48M3kM1WPPiBx_jIQkgh4W5gP84Z84iB6smQO-6tyQ
NEXT_PUBLIC_COINMARKETCAP_API_KEY=2a4f28b9578843eaa980935455ece537
NEXT_PUBLIC_TATUM_API_KEY_MAINNET=t-6914b5f9e023d7c20d9066cd-085e0bf0b53244f88c14dd5c
EOF
```

### 4. Build Frontend
```bash
# Increase memory if needed
export NODE_OPTIONS="--max-old-space-size=4096"

# Build
npm run build
```

### 5. Verify Build
```bash
# Check required files exist
ls -la .next/prerender-manifest.json
ls -la .next/BUILD_ID
ls -ld .next/server

# Should see files, not errors
```

### 6. Restart with PM2
```bash
cd /var/www/Crypto-Wallet
pm2 start ecosystem.config.js
pm2 save
pm2 status
```

---

## Troubleshooting

### Build Fails with Memory Error
```bash
# Increase Node.js memory
NODE_OPTIONS="--max-old-space-size=4096" npm run build
```

### Build Fails with TypeScript Errors
```bash
# Check TypeScript errors
npm run type-check

# If too many errors, temporarily skip type checking
# Edit next.config.js and add:
typescript: {
  ignoreBuildErrors: true
}
```

### Build Completes But Files Missing
```bash
# Check build output for warnings
npm run build 2>&1 | tee build.log

# Look for errors about:
# - Missing pages
# - Build failures
# - Type errors
```

### Port 3000 Already in Use
```bash
# Find what's using port 3000
lsof -i :3000

# Kill the process
kill -9 <PID>
```

### Environment Variables Not Loading
```bash
# Verify .env.local is in frontend directory
cd /var/www/Crypto-Wallet/frontend
cat .env.local

# Check if variables are accessible
node -e "require('dotenv').config({path:'.env.local'}); console.log(process.env.NEXT_PUBLIC_API_URL)"
```

---

## Expected Build Output

A successful build should show:
```
✓ Compiled successfully
✓ Linting and checking validity of types
✓ Collecting page data
✓ Generating static pages (X/X)
✓ Finalizing page optimization

Route (app)                              Size     First Load JS
┌ ○ /                                    X kB    Y kB
├ ○ /auth/login                          X kB    Y kB
├ ○ /auth/register                       X kB    Y kB
...
```

---

## Verification Checklist

After rebuild, verify:

- [ ] `.next` directory exists
- [ ] `.next/prerender-manifest.json` exists
- [ ] `.next/BUILD_ID` exists
- [ ] `.next/server` directory exists
- [ ] `.next/static` directory exists
- [ ] PM2 shows frontend as "online"
- [ ] No errors in `pm2 logs crypto-wallet-frontend`
- [ ] Frontend accessible at `https://blockdigit.io`

---

## After Successful Build

```bash
# Check PM2 status
pm2 status

# Should show both services online:
# ┌────┬────────────────────┬──────────┬──────┬───────────┬──────────┬──────────┐
# │ id │ name               │ mode     │ ↺    │ status    │ cpu      │ memory   │
# ├────┼────────────────────┼──────────┼──────┼───────────┼──────────┼──────────┤
# │ 0  │ crypto-wallet-bac… │ fork     │ 0    │ online    │ 0%       │ XXmb     │
# │ 1  │ crypto-wallet-fro… │ fork     │ 0    │ online    │ 0%       │ XXmb     │
# └────┴────────────────────┴──────────┴──────┴───────────┴──────────┴──────────┘

# Monitor logs
pm2 logs --lines 50

# Save configuration
pm2 save
```

---

## What Was Fixed

1. ✅ **ecosystem.config.js** - Now checks for actual build files, not just directory
2. ✅ **fix-vps.sh** - Improved build verification
3. ✅ **rebuild-frontend.sh** - New script for clean rebuild
4. ✅ **Better error detection** - Checks for required files after build

---

**Last Updated**: Current Fix  
**Status**: Ready to use

