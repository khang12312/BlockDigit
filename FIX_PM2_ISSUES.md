# 🔧 Fix PM2 Issues - Quick Guide

## Current Issues

1. ✅ **Backend is running** - No action needed
2. ⚠️ **Frontend build missing** - Need to build frontend
3. ⚠️ **PM2 PID errors** - Old process cleanup needed

## Quick Fix Commands

### 1. Clean Up Old PM2 Processes

```bash
# Stop all processes
pm2 stop all

# Delete all processes
pm2 delete all

# Clear PM2 logs (optional)
pm2 flush

# Verify clean state
pm2 list
# Should show: "No process found"
```

### 2. Build Frontend

```bash
cd /var/www/Crypto-Wallet/frontend
npm run build
```

### 3. Restart with Ecosystem Config

```bash
cd /var/www/Crypto-Wallet
pm2 start ecosystem.config.js
pm2 save
```

### 4. Verify Status

```bash
pm2 status
pm2 logs --lines 50
```

## Expected Output After Fix

```bash
$ pm2 status
┌────┬────────────────────┬──────────┬──────┬───────────┬──────────┬──────────┐
│ id │ name               │ mode     │ ↺    │ status    │ cpu      │ memory   │
├────┼────────────────────┼──────────┼──────┼───────────┼──────────┼──────────┤
│ 0  │ crypto-wallet-bac… │ fork     │ 0    │ online    │ 0%       │ 34.8mb   │
│ 1  │ crypto-wallet-fro… │ fork     │ 0    │ online    │ 0%       │ 45.2mb   │
└────┴────────────────────┴──────────┴──────┴───────────┴──────────┴──────────┘
```

## If Issues Persist

### Check PM2 Daemon
```bash
# Restart PM2 daemon
pm2 kill
pm2 resurrect
```

### Check Logs Directory
```bash
# Ensure logs directory exists
mkdir -p /var/www/Crypto-Wallet/logs
chmod 755 /var/www/Crypto-Wallet/logs
```

### Check Permissions
```bash
# Ensure proper ownership
chown -R $USER:$USER /var/www/Crypto-Wallet
```

### Manual Process Check
```bash
# Check if processes are actually running
ps aux | grep node

# Check ports
netstat -tulpn | grep -E '3000|5000'
```

