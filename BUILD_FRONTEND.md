# 🚀 Build Frontend for Production

## Quick Build Commands

### On VPS Server:

```bash
# Navigate to project root
cd /var/www/Crypto-Wallet

# Navigate to frontend
cd frontend

# Install dependencies (if not already installed)
npm install

# Build for production
npm run build

# Verify build was created
ls -la .next

# Go back to root
cd ..

# Now start with PM2 (frontend will be included)
pm2 restart ecosystem.config.js
```

## Step-by-Step Instructions

### 1. Check Current Status
```bash
cd /var/www/Crypto-Wallet
pm2 status
```

### 2. Build Frontend
```bash
cd frontend
npm run build
```

**Expected output:**
```
> block-digit-wallet-frontend@1.0.0 build
> next build

Creating an optimized production build...
✓ Compiled successfully
✓ Linting and checking validity of types
✓ Collecting page data
✓ Generating static pages (X/X)
✓ Finalizing page optimization

Route (app)                              Size     First Load JS
┌ ○ /                                    X kB    Y kB
├ ○ /auth/login                          X kB    Y kB
...
```

### 3. Verify Build
```bash
# Check if .next directory exists
ls -la .next

# Should see files like:
# - .next/
#   - BUILD_ID
#   - server/
#   - static/
```

### 4. Restart PM2 with Frontend
```bash
cd /var/www/Crypto-Wallet

# Stop current processes
pm2 stop all

# Delete old processes
pm2 delete all

# Start fresh with ecosystem config
pm2 start ecosystem.config.js

# Check status
pm2 status

# View logs
pm2 logs
```

## Troubleshooting

### Build Fails with Memory Error
```bash
# Increase Node.js memory limit
NODE_OPTIONS="--max-old-space-size=4096" npm run build
```

### Build Fails with TypeScript Errors
```bash
# Skip type checking during build (not recommended for production)
# Edit frontend/next.config.js and add:
typescript: {
  ignoreBuildErrors: true
}
```

### Frontend Still Not Starting
```bash
# Check if .next directory exists
ls -la frontend/.next

# Check frontend logs
pm2 logs crypto-wallet-frontend

# Check if port 3000 is available
netstat -tulpn | grep 3000
```

### Environment Variables Not Loading
```bash
# Verify .env.local exists in frontend directory
ls -la frontend/.env.local

# Check if variables are set correctly
cat frontend/.env.local | grep NEXT_PUBLIC
```

## After Successful Build

### Verify Both Services Running
```bash
pm2 status

# Should see:
# ┌────┬────────────────────┬──────────┬──────┬───────────┬──────────┬──────────┐
# │ id │ name               │ mode     │ ↺    │ status    │ cpu      │ memory   │
# ├────┼────────────────────┼──────────┼──────┼───────────┼──────────┼──────────┤
# │ 0  │ crypto-wallet-bac │ fork     │ 0    │ online    │ 0%       │ XXmb     │
# │ 1  │ crypto-wallet-fro │ fork     │ 0    │ online    │ 0%       │ XXmb     │
# └────┴────────────────────┴──────────┴──────┴───────────┴──────────┴──────────┘
```

### Test Endpoints
```bash
# Backend health check
curl http://localhost:5000/health

# Frontend (if accessible)
curl http://localhost:3000
```

### Save PM2 Configuration
```bash
# Save current PM2 process list
pm2 save

# Setup PM2 to start on system boot
pm2 startup
# (Follow the command it outputs)
```

## Production Checklist

- [ ] Frontend built successfully (`npm run build`)
- [ ] `.next` directory exists in `frontend/`
- [ ] Both services running in PM2
- [ ] Backend accessible at `https://blockdigit.io/api/v1/health`
- [ ] Frontend accessible at `https://blockdigit.io`
- [ ] No errors in PM2 logs
- [ ] Environment variables set correctly
- [ ] PM2 saved and configured for auto-start

