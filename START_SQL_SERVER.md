# 🚀 Start SQL Server - Quick Guide

## Step 1: Start SQL Server Service

### Method 1: Using Services (Easiest)
1. Press `Win + R`
2. Type: `services.msc`
3. Press Enter
4. Find: **SQL Server (SQLEXPRESS)**
5. Right-click → **Start**
6. Also start: **SQL Server Browser**

### Method 2: Using PowerShell (Run as Administrator)
```powershell
# Start SQL Server
Start-Service -Name "MSSQL$SQLEXPRESS"

# Start SQL Server Browser
Start-Service -Name "SQLBrowser"

# Check status
Get-Service -Name "MSSQL$SQLEXPRESS"
Get-Service -Name "SQLBrowser"
```

### Method 3: Using Command Prompt (Run as Administrator)
```cmd
net start "MSSQL$SQLEXPRESS"
net start "SQLBrowser"
```

---

## Step 2: Enable TCP/IP Protocol

1. Press `Win + R`
2. Type: `SQLServerManager15.msc` (or search "SQL Server Configuration Manager")
3. Press Enter
4. Navigate to: **SQL Server Network Configuration** → **Protocols for SQLEXPRESS**
5. Right-click **Named Pipes** → **Enable**
6. Right-click **TCP/IP** → **Enable**
7. Restart SQL Server service

---

## Step 3: Test Connection

```powershell
cd backend
npm run db:test
```

If successful, you'll see:
```
✅ SQL Server Connected Successfully
✅ Database exists!
✅ Database connection successful!
```

---

## Step 4: Create Tables

```powershell
npm run db:sync
```

---

## Step 5: Seed Data

```powershell
# Create super admin
npm run db:seed:admin

# Create mining packages
npm run db:seed:mining
```

---

## Step 6: Start Server

```powershell
npm run dev
```

---

## 🆘 Troubleshooting

### SQL Server Not Installed?
Download and install SQL Server Express:
https://www.microsoft.com/en-us/sql-server/sql-server-downloads

### Service Won't Start?
1. Check Windows Event Viewer for errors
2. Verify SQL Server is installed correctly
3. Try reinstalling SQL Server Express

### Connection Still Fails?
1. Check firewall settings
2. Verify SQL Server Browser is running
3. Check .env file configuration

---

## ✅ Quick Start Commands

Run these in order:
```powershell
# 1. Start services (Run PowerShell as Administrator)
Start-Service -Name "MSSQL$SQLEXPRESS"
Start-Service -Name "SQLBrowser"

# 2. Test connection
cd backend
npm run db:test

# 3. Create tables
npm run db:sync

# 4. Create admin
npm run db:seed:admin

# 5. Seed packages
npm run db:seed:mining

# 6. Start server
npm run dev
```

---

**Need help?** Check CURRENT_STATUS.md for more details.
