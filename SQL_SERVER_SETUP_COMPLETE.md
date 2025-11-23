# 🗄️ SQL Server Setup Guide - Complete

## Overview

This guide will help you set up SQL Server for the Block Digit Wallet application.

## Prerequisites

- ✅ SQL Server Express installed (or SQL Server)
- ✅ Windows OS (or SQL Server on Linux)
- ✅ Node.js 18+ installed
- ✅ Backend dependencies installed (`npm install`)

---

## Step 1: Verify SQL Server Installation

### Check if SQL Server is Installed
```powershell
# Check SQL Server service
Get-Service -Name "*SQL*"
```

### Check SQL Server Instance
```powershell
# List all SQL Server instances
Get-Service | Where-Object {$_.Name -like "*SQL*"}
```

Common instances:
- `MSSQLSERVER` (Default instance)
- `SQLEXPRESS` (Express instance)

---

## Step 2: Start SQL Server Services

### Method 1: Using Services (GUI)
1. Press `Win + R`
2. Type `services.msc` and press Enter
3. Find and start:
   - **SQL Server (SQLEXPRESS)** or **SQL Server (MSSQLSERVER)**
   - **SQL Server Browser** (optional but recommended)

### Method 2: Using PowerShell
```powershell
# Start SQL Server Express
Start-Service -Name "MSSQL$SQLEXPRESS"

# Start SQL Server Browser (if needed)
Start-Service -Name "SQLBrowser"
```

---

## Step 3: Enable TCP/IP Protocol

### Using SQL Server Configuration Manager

1. **Open SQL Server Configuration Manager**
   - Press `Win + R`
   - Type `SQLServerManager<version>.msc` (e.g., `SQLServerManager16.msc`)
   - Or search "SQL Server Configuration Manager" in Start Menu

2. **Enable TCP/IP**
   - Navigate to: `SQL Server Network Configuration` → `Protocols for SQLEXPRESS` (or your instance)
   - Right-click **TCP/IP** → **Enable**
   - Right-click **Named Pipes** → **Enable** (optional but recommended)

3. **Configure TCP/IP**
   - Right-click **TCP/IP** → **Properties**
   - Go to **IP Addresses** tab
   - Scroll to **IPAll** section
   - Set **TCP Dynamic Ports**: (leave empty or set to 0)
   - Set **TCP Port**: `1433` (or your preferred port)
   - Click **OK**

4. **Restart SQL Server Service**
   - Go back to **SQL Server Services**
   - Right-click **SQL Server (SQLEXPRESS)** → **Restart**

---

## Step 4: Enable SQL Server Authentication (Optional)

### If using SQL Authentication (username/password):

1. **Open SQL Server Management Studio (SSMS)**
   - Connect with Windows Authentication

2. **Enable Mixed Mode Authentication**
   - Right-click server → **Properties**
   - Go to **Security** tab
   - Select **SQL Server and Windows Authentication mode**
   - Click **OK**

3. **Set SA Password**
   - Expand **Security** → **Logins**
   - Right-click **sa** → **Properties**
   - Go to **General** tab → Set password
   - Go to **Status** tab → Set **Login** to **Enabled**
   - Click **OK**

4. **Restart SQL Server Service**

---

## Step 5: Configure Environment Variables

### Create/Update `.env` file in `backend/` directory:

```env
# Database Configuration
DB_HOST=localhost
DB_PORT=1433
DB_INSTANCE=SQLEXPRESS
DB_NAME=blockdigit_wallet
DB_USERNAME=sa
DB_PASSWORD=YourPasswordHere

# OR for Windows Authentication (leave username/password empty):
# DB_USERNAME=
# DB_PASSWORD=
```

### For Named Instance (SQLEXPRESS):
```env
DB_HOST=localhost\SQLEXPRESS
DB_PORT=1433
DB_INSTANCE=SQLEXPRESS
DB_NAME=blockdigit_wallet
```

### For Default Instance:
```env
DB_HOST=localhost
DB_PORT=1433
DB_NAME=blockdigit_wallet
```

---

## Step 6: Test Database Connection

```bash
cd backend
npm run db:test
```

**Expected Output:**
```
✅ Connection successful!
✅ Query successful! Result: 2
✅ Database exists!
```

If connection fails, see **Troubleshooting** section below.

---

## Step 7: Create Database Tables

```bash
npm run db:sync
```

This will create all required tables:
- users
- wallet_addresses
- mining_packages
- user_mining
- transactions
- withdrawal_requests
- system_settings
- conversion_rates
- crypto_prices
- staking_pools
- user_staking
- kyc_documents
- announcements
- audit_logs
- email_verifications
- referral_tree
- mining_purchase_requests

---

## Step 8: Seed Database

### Seed Everything (Recommended)
```bash
npm run db:seed:all
```

This will:
- Create super admin account
- Seed all mining packages

### Or Seed Individually
```bash
# Create super admin only
npm run db:seed:admin

# Seed mining packages only
npm run db:seed:mining
```

---

## Step 9: Start Backend Server

```bash
npm run dev
```

**Expected Output:**
```
✅ SQL Server Connected Successfully
🚀 Server running on port 5000
```

---

## Troubleshooting

### Issue 1: Connection Failed - Login Failed

**Error:** `Login failed for user 'sa'`

**Solutions:**
1. **Check SQL Authentication is enabled** (Step 4)
2. **Verify password** in `.env` file
3. **Try Windows Authentication** (leave username/password empty)
4. **Check SA account is enabled** in SSMS

---

### Issue 2: Connection Failed - Cannot Connect

**Error:** `ECONNREFUSED` or `Failed to connect`

**Solutions:**
1. **Check SQL Server is running:**
   ```powershell
   Get-Service -Name "MSSQL$SQLEXPRESS"
   ```

2. **Enable TCP/IP** (Step 3)

3. **Check Firewall:**
   ```powershell
   # Allow SQL Server through firewall
   New-NetFirewallRule -DisplayName "SQL Server" -Direction Inbound -Protocol TCP -LocalPort 1433 -Action Allow
   ```

4. **Verify Port:**
   - Check SQL Server Configuration Manager
   - Verify TCP Port is set correctly

---

### Issue 3: Instance Not Found

**Error:** `Named instance not found`

**Solutions:**
1. **Start SQL Server Browser service**
2. **Check instance name** in `.env` file
3. **Use full server name:** `localhost\SQLEXPRESS`

---

### Issue 4: Database Does Not Exist

**Error:** `Cannot open database 'blockdigit_wallet'`

**Solutions:**
1. **Run test connection** - it will auto-create database
2. **Or create manually in SSMS:**
   ```sql
   CREATE DATABASE blockdigit_wallet;
   ```

---

### Issue 5: Port Already in Use

**Error:** `Port 1433 is already in use`

**Solutions:**
1. **Find what's using the port:**
   ```powershell
   netstat -ano | findstr :1433
   ```

2. **Use different port** in SQL Server Configuration Manager
3. **Update `.env`** with new port

---

## Connection String Examples

### Windows Authentication
```
Server=localhost\SQLEXPRESS;Database=blockdigit_wallet;Trusted_Connection=true;
```

### SQL Authentication
```
Server=localhost\SQLEXPRESS;Database=blockdigit_wallet;User Id=sa;Password=YourPassword;
```

### With Port
```
Server=localhost,1433;Database=blockdigit_wallet;User Id=sa;Password=YourPassword;
```

---

## Verification Checklist

- [ ] SQL Server service is running
- [ ] TCP/IP protocol is enabled
- [ ] SQL Server Browser is running (for named instances)
- [ ] Firewall allows SQL Server port
- [ ] `.env` file is configured correctly
- [ ] `npm run db:test` succeeds
- [ ] `npm run db:sync` creates tables
- [ ] `npm run db:seed:all` seeds data
- [ ] `npm run dev` starts server successfully

---

## Quick Start Commands

```bash
# 1. Test connection
npm run db:test

# 2. Create tables
npm run db:sync

# 3. Seed database
npm run db:seed:all

# 4. Start server
npm run dev
```

---

## Admin Credentials

After seeding:
```
Email:    admin@blockdigit.com
Username: superadmin
Password: Admin@BlockDigit2025!
```

**⚠️ IMPORTANT**: Change password after first login!

---

## Additional Resources

- **SQL Server Management Studio (SSMS)**: Download from Microsoft
- **SQL Server Configuration Manager**: Built-in Windows tool
- **Documentation**: See `FIND_SQL_CREDENTIALS.md` for detailed setup

---

## Support

If you encounter issues:
1. Check the troubleshooting section above
2. Verify all prerequisites are met
3. Check SQL Server error logs
4. Review `.env` configuration

---

**Last Updated**: December 2024
**Status**: ✅ Ready for Production

