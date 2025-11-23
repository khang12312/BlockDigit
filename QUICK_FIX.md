# 🚨 Quick Fix - Frontend Build Missing Files

## Problem
The `.next/prerender-manifest.json` file is missing, causing the frontend to crash.

## Immediate Fix

Run these commands on your VPS:

```bash
cd /var/www/Crypto-Wallet

# 1. Stop frontend
pm2 stop crypto-wallet-frontend
pm2 delete crypto-wallet-frontend

# 2. Diagnose the issue
cd frontend
bash ../diagnose-build.sh

# 3. Clean rebuild
cd ..
bash complete-rebuild.sh
```

## Or Manual Steps

```bash
cd /var/www/Crypto-Wallet/frontend

# Stop PM2 process
pm2 stop crypto-wallet-frontend
pm2 delete crypto-wallet-frontend

# Clean everything
rm -rf .next
rm -rf node_modules/.cache
rm -rf .swc

# Verify environment
ls -la .env.local
# If missing, you need to create it with your production values

# Rebuild with more memory
export NODE_OPTIONS="--max-old-space-size=4096"
npm run build

# Verify build
ls -la .next/BUILD_ID
ls -la .next/prerender-manifest.json

# If files exist, restart
cd ..
pm2 start ecosystem.config.js
pm2 save
```

## Check Build Output

After running `npm run build`, you should see:
```
✓ Compiled successfully
✓ Linting and checking validity of types
✓ Collecting page data
✓ Generating static pages (X/X)
✓ Finalizing page optimization
```

If you see errors, fix them before proceeding.

## Common Issues

### 1. Build Fails with TypeScript Errors
```bash
# Temporarily skip type checking
# Edit next.config.js, add:
typescript: {
  ignoreBuildErrors: true
}
```

### 2. Build Fails with Memory Error
```bash
# Already handled with NODE_OPTIONS
export NODE_OPTIONS="--max-old-space-size=4096"
npm run build
```

### 3. Environment Variables Missing
```bash
# Create .env.local in frontend directory
cd /var/www/Crypto-Wallet/frontend
nano .env.local

# Add your production values (see your frontend .env file)
```

### 4. Next.js Not Installed
```bash
cd /var/www/Crypto-Wallet/frontend
npm install
```

## After Successful Build

Verify these files exist:
```bash
cd /var/www/Crypto-Wallet/frontend
ls -la .next/BUILD_ID          # Should exist
ls -la .next/server            # Should be a directory
ls -la .next/static            # Should be a directory
```

Then restart:
```bash
cd /var/www/Crypto-Wallet
pm2 start ecosystem.config.js
pm2 save
pm2 status
```

