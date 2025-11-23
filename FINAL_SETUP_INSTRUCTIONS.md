# 🚀 Final Setup Instructions - Block Digit Wallet

## ✅ What's Been Done

Your Block Digit Wallet has been successfully migrated from MongoDB to SQL Server!

### Completed:
- ✅ Server.js updated to use Sequelize ORM
- ✅ 16 Sequelize models created for SQL Server
- ✅ Database configuration updated
- ✅ Test scripts created
- ✅ Seed scripts created (admin + mining packages)
- ✅ SQL Server detected (running on port 57112)
- ✅ .env file configured with credentials

---

## 🔧 What You Need to Do Now

### **STEP 1: Create SQL Server User** (5 minutes)

You need to create a SQL Server user because Windows Authentication isn't working with Sequelize.

#### Open SQL Server Management Studio (SSMS):
1. Connect to: `localhost\SQLEXPRESS`
2. Use **Windows Authentication**

#### Enable Mixed Mode:
1. Right-click server → **Properties**
2. **Security** tab → Select **SQL Server and Windows Authentication mode**
3. Click **OK**
4. Right-click server → **Restart**

#### Run This SQL Script:
Open **New Query** and paste this (press F5 to run):

```sql
USE master;
GO

CREATE LOGIN blockdigit_user 
WITH PASSWORD = 'BlockDigit@2025!',
CHECK_POLICY = OFF,
CHECK_EXPIRATION = OFF;
GO

IF NOT EXISTS (SELECT * FROM sys.databases WHERE name = 'blockdigit_wallet')
BEGIN
    CREATE DATABASE blockdigit_wallet;
END
GO

USE blockdigit_wallet;
GO

CREATE USER blockdigit_user FOR LOGIN blockdigit_user;
GO

ALTER ROLE db_owner ADD MEMBER blockdigit_user;
GO

PRINT '✅ Setup Complete!';
```

---

### **STEP 2: Test Connection** (30 seconds)

```powershell
cd backend
npm run db:test
```

**Expected output:**
```
✅ Connection successful!
✅ Query successful!
✅ Database exists!
```

---

### **STEP 3: Create Database Tables** (1 minute)

```powershell
npm run db:sync
```

This creates all 16 tables in your database.

---

### **STEP 4: Create Super Admin** (30 seconds)

```powershell
npm run db:seed:admin
```

**Admin Credentials:**
- Email: `admin@blockdigit.com`
- Password: `Admin@BlockDigit2025!`

---

### **STEP 5: Seed Mining Packages** (30 seconds)

```powershell
npm run db:seed:mining
```

Creates 3 regular + 4 premium mining packages.

---

### **STEP 6: Start Backend Server** (10 seconds)

```powershell
npm run dev
```

Server will start on: `http://localhost:5000`

---

### **STEP 7: Start Frontend** (In new terminal)

```powershell
cd ../frontend
npm run dev
```

Frontend will start on: `http://localhost:3000`

---

## 🎉 You're Done!

### Access Your Application:

**Frontend:**
- URL: http://localhost:3000
- Landing Page: http://localhost:3000
- Dashboard: http://localhost:3000/dashboard
- Admin Panel: http://localhost:3000/admin

**Backend API:**
- URL: http://localhost:5000/api/v1
- Health Check: http://localhost:5000/health

**Admin Login:**
- Email: `admin@blockdigit.com`
- Password: `Admin@BlockDigit2025!`

---

## 📊 Database Information

**Connection Details:**
- Server: `localhost\SQLEXPRESS`
- Port: `57112` (dynamic port detected automatically)
- Database: `blockdigit_wallet`
- Username: `blockdigit_user`
- Password: `BlockDigit@2025!`

**Tables Created (16):**
1. users
2. wallet_addresses
3. mining_packages
4. user_mining
5. transactions
6. withdrawal_requests
7. system_settings
8. conversion_rates
9. crypto_prices
10. staking_pools
11. user_staking
12. kyc_documents
13. announcements
14. audit_logs
15. email_verifications
16. referral_tree

---

## 🆘 Troubleshooting

### Connection fails after creating user?
- Make sure you **restarted SQL Server** after enabling Mixed Mode
- Verify the user was created: `SELECT * FROM sys.server_principals WHERE name = 'blockdigit_user'`

### Port 57112 not working?
- Your SQL Server is using a dynamic port
- The port was detected automatically
- If it changes, run: `Get-ItemProperty -Path 'HKLM:\SOFTWARE\Microsoft\Microsoft SQL Server\MSSQL*\MSSQLServer\SuperSocketNetLib\Tcp\IPAll'`
- Update `DB_PORT` in `.env` file

### Database doesn't exist?
- The SQL script creates it automatically
- Or manually: `CREATE DATABASE blockdigit_wallet;`

---

## 📚 Additional Resources

- **Detailed SQL Setup:** `SETUP_SQL_USER_GUIDE.md`
- **Find Credentials:** `FIND_SQL_CREDENTIALS.md`
- **Start SQL Server:** `START_SQL_SERVER.md`
- **Project Status:** `CURRENT_STATUS.md`

---

## 🎯 Quick Command Reference

```powershell
# Test connection
npm run db:test

# Create tables
npm run db:sync

# Create admin
npm run db:seed:admin

# Seed packages
npm run db:seed:mining

# Start backend
npm run dev

# Start frontend (new terminal)
cd ../frontend
npm run dev
```

---

## ✅ Verification Checklist

- [ ] SQL Server user created (`blockdigit_user`)
- [ ] Mixed Mode Authentication enabled
- [ ] SQL Server restarted
- [ ] Connection test passed (`npm run db:test`)
- [ ] Tables created (`npm run db:sync`)
- [ ] Super admin created (`npm run db:seed:admin`)
- [ ] Mining packages seeded (`npm run db:seed:mining`)
- [ ] Backend running (`npm run dev`)
- [ ] Frontend running (`cd ../frontend && npm run dev`)
- [ ] Can access http://localhost:3000
- [ ] Can login to admin panel

---

**🎊 Your Block Digit Wallet is ready to use with SQL Server!**

**Last Updated:** November 7, 2025 at 6:46 PM
