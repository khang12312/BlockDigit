# 🔐 Create SQL Server User - Quick Guide

## Step 1: Open SQL Server Management Studio (SSMS)

1. Open **SQL Server Management Studio**
2. Connect to: `localhost\SQLEXPRESS`
3. Use **Windows Authentication**

---

## Step 2: Enable Mixed Mode Authentication

1. Right-click on server name (top of Object Explorer)
2. Select **Properties**
3. Go to **Security** page
4. Select: **SQL Server and Windows Authentication mode**
5. Click **OK**
6. **Restart SQL Server** (right-click server → Restart)

---

## Step 3: Run This SQL Script

Copy and paste this into a **New Query** window and press **F5**:

```sql
-- Create Login
USE master;
GO

IF EXISTS (SELECT * FROM sys.server_principals WHERE name = 'blockdigit_user')
BEGIN
    DROP LOGIN blockdigit_user;
END
GO

CREATE LOGIN blockdigit_user 
WITH PASSWORD = 'BlockDigit@2025!',
CHECK_POLICY = OFF,
CHECK_EXPIRATION = OFF;
GO

-- Create Database
IF NOT EXISTS (SELECT * FROM sys.databases WHERE name = 'blockdigit_wallet')
BEGIN
    CREATE DATABASE blockdigit_wallet;
END
GO

-- Create User
USE blockdigit_wallet;
GO

IF EXISTS (SELECT * FROM sys.database_principals WHERE name = 'blockdigit_user')
BEGIN
    DROP USER blockdigit_user;
END
GO

CREATE USER blockdigit_user FOR LOGIN blockdigit_user;
GO

-- Grant Permissions
ALTER ROLE db_owner ADD MEMBER blockdigit_user;
GO

PRINT '✅ Setup Complete!';
PRINT 'Username: blockdigit_user';
PRINT 'Password: BlockDigit@2025!';
```

---

## Step 4: Verify Setup

Run this query to verify:

```sql
SELECT name, type_desc 
FROM sys.server_principals 
WHERE name = 'blockdigit_user';
```

You should see one row with the user.

---

## Step 5: Test Connection

Go back to your terminal and run:

```powershell
cd backend
npm run db:test
```

You should see:
```
✅ Connection successful!
✅ Query successful!
✅ Database exists!
```

---

## Step 6: Create Tables

```powershell
npm run db:sync
```

---

## Step 7: Seed Data

```powershell
# Create super admin
npm run db:seed:admin

# Create mining packages
npm run db:seed:mining
```

---

## Step 8: Start Server

```powershell
npm run dev
```

---

## 🎉 Done!

Your Block Digit Wallet backend is now running with SQL Server!

**Credentials:**
- Server: `localhost\SQLEXPRESS` (port 57112)
- Database: `blockdigit_wallet`
- Username: `blockdigit_user`
- Password: `BlockDigit@2025!`

**Admin Panel Login:**
- Email: `admin@blockdigit.com`
- Password: `Admin@BlockDigit2025!`
- URL: `http://localhost:3000/admin`

---

## 🆘 Troubleshooting

### "Login failed for user 'blockdigit_user'"
- Make sure you enabled Mixed Mode Authentication (Step 2)
- Restart SQL Server after enabling it

### "Cannot open database 'blockdigit_wallet'"
- The script creates it automatically
- Or manually: `CREATE DATABASE blockdigit_wallet;`

### Still having issues?
- Check that SQL Server is running
- Verify port 57112 is correct (it was detected automatically)
- Make sure .env file has the correct credentials
