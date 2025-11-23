# 🔐 Find SQL Server Username & Password

## ✅ SQL Server is Running!

Your SQL Server (SQLEXPRESS) is already running. Now you need to configure authentication.

---

## Option 1: Use Windows Authentication (Recommended - No Password Needed)

This is the easiest method and doesn't require a password.

### Update your `.env` file:

```env
# Leave username and password EMPTY for Windows Authentication
DB_HOST=localhost
DB_PORT=1433
DB_INSTANCE=SQLEXPRESS
DB_USERNAME=
DB_PASSWORD=
DB_NAME=blockdigit_wallet
```

**This should work automatically!**

---

## Option 2: Use SQL Server Authentication (SA Account)

If you want to use SQL Server authentication, follow these steps:

### Step 1: Enable SQL Server Authentication

1. Open **SQL Server Management Studio (SSMS)**
   - If not installed, download from: https://aka.ms/ssmsfullsetup
   
2. Connect using Windows Authentication:
   - Server name: `localhost\SQLEXPRESS`
   - Authentication: **Windows Authentication**
   - Click **Connect**

3. Enable Mixed Mode Authentication:
   - Right-click server name → **Properties**
   - Go to **Security** page
   - Select **SQL Server and Windows Authentication mode**
   - Click **OK**

### Step 2: Set SA Password

1. In SSMS, expand **Security** → **Logins**
2. Right-click **sa** → **Properties**
3. Go to **General** page
4. Set a strong password (e.g., `Admin@2025!`)
5. Go to **Status** page
6. Set **Login:** to **Enabled**
7. Click **OK**

### Step 3: Restart SQL Server

```powershell
# Run as Administrator
Restart-Service -Name "MSSQL$SQLEXPRESS"
```

### Step 4: Update `.env` file

```env
DB_HOST=localhost
DB_PORT=1433
DB_INSTANCE=SQLEXPRESS
DB_USERNAME=sa
DB_PASSWORD=Admin@2025!
DB_NAME=blockdigit_wallet
```

---

## Option 3: Create New SQL User

### In SSMS:

1. Connect to server
2. Expand **Security** → **Logins**
3. Right-click **Logins** → **New Login**
4. Enter:
   - Login name: `blockdigit_admin`
   - Select **SQL Server authentication**
   - Password: `BlockDigit@2025!`
   - Uncheck **Enforce password policy** (for development)
5. Go to **Server Roles** page
6. Check **sysadmin**
7. Click **OK**

### Update `.env`:

```env
DB_HOST=localhost
DB_PORT=1433
DB_INSTANCE=SQLEXPRESS
DB_USERNAME=blockdigit_admin
DB_PASSWORD=BlockDigit@2025!
DB_NAME=blockdigit_wallet
```

---

## 🧪 Test Connection

After updating `.env`, test the connection:

```powershell
cd backend
npm run db:test
```

---

## ✅ Recommended Configuration (Easiest)

**For development, use Windows Authentication:**

Your current `.env` file should have:
```env
DB_HOST=localhost
DB_PORT=1433
DB_INSTANCE=SQLEXPRESS
DB_USERNAME=
DB_PASSWORD=
DB_NAME=blockdigit_wallet
```

This uses your Windows account to connect - no password needed!

---

## 🆘 Still Having Issues?

### Check if SQL Server accepts connections:

```powershell
# Test if SQL Server is listening
Test-NetConnection -ComputerName localhost -Port 1433
```

### Enable TCP/IP:

1. Open **SQL Server Configuration Manager**
2. Go to: **SQL Server Network Configuration** → **Protocols for SQLEXPRESS**
3. Right-click **TCP/IP** → **Enable**
4. Right-click **TCP/IP** → **Properties**
5. Go to **IP Addresses** tab
6. Scroll to **IPALL**
7. Set **TCP Port** to: `1433`
8. Click **OK**
9. Restart SQL Server service

---

## 🚀 Quick Start (After Configuration)

```powershell
# 1. Test connection
npm run db:test

# 2. Create tables
npm run db:sync

# 3. Create admin
npm run db:seed:admin

# 4. Seed packages
npm run db:seed:mining

# 5. Start server
npm run dev
```

---

## 📝 Current Status

✅ SQL Server (SQLEXPRESS) - **Running**  
✅ SQL Server Browser - **Running**  
⏳ Need to configure authentication  
⏳ Need to test connection
