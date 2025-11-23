# ⚡ Quick Start - MySQL Migration

**5-Minute Setup Guide**

---

## 🚀 Quick Commands

### **1. Install MySQL (Windows)**
```powershell
# Using Chocolatey
choco install mysql

# Or download installer from:
# https://dev.mysql.com/downloads/mysql/
```

### **2. Start MySQL Service**
```powershell
net start MySQL80
```

### **3. Create Database**
```powershell
# Login to MySQL
mysql -u root -p

# In MySQL prompt:
CREATE DATABASE blockdigit_wallet;
EXIT;
```

### **4. Update Backend**
```bash
cd backend

# Install packages
npm install mysql2 sequelize
npm uninstall mongoose mongodb

# Update .env file (see below)

# Run migrations (after creating models)
npm run db:migrate

# Seed data
npm run db:seed

# Start server
npm run dev
```

---

## 📝 Update .env File

Replace MongoDB section with:

```env
# DATABASE - MYSQL
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USERNAME=root
DB_PASSWORD=your_mysql_password
DB_NAME=blockdigit_wallet

# Remove these:
# MONGODB_URI=...
# ALCHEMY_API_KEY=...
# INFURA_PROJECT_ID=...
# NOWPAYMENTS_API_KEY=...
# (All will be admin-controlled)
```

---

## 📊 What You Get

### **Admin Panel Controls:**
- ✅ Blockchain settings (RPC URLs, hot wallet)
- ✅ Email configuration (SMTP settings)
- ✅ Payment settings (API keys, fees)
- ✅ Mining parameters (speed, rewards)
- ✅ Crypto prices (manual or API)
- ✅ Conversion rates (USDT to USDT.z)
- ✅ Security settings (JWT, rate limits)

### **No More:**
- ❌ Hardcoded API keys
- ❌ Settings in .env file
- ❌ Code changes for configuration
- ❌ Server restarts for settings

---

## 🎯 Key Changes

| Before | After |
|--------|-------|
| MongoDB | MySQL |
| Mongoose | Sequelize |
| .env settings | Database settings |
| Hardcoded APIs | Admin-controlled |
| 20 Mongoose models | 16 Sequelize models |

---

## 📁 Files Created

✅ `backend/config/database.js`  
✅ `backend/src/models/sequelize/index.js`  
✅ `backend/src/models/sequelize/User.js`  
✅ `backend/src/models/sequelize/SystemSetting.js`  
⏳ 12 more models to create  

---

## 📚 Full Documentation

- **`MYSQL_MIGRATION_GUIDE.md`** - Complete database schema
- **`IMPLEMENTATION_STEPS.md`** - Step-by-step guide
- **`MIGRATION_SUMMARY.md`** - Overview and benefits

---

## ⏱️ Time Estimate

- MySQL setup: 15 minutes
- Package installation: 5 minutes
- Model creation: 2 hours
- Route updates: 3 hours
- Testing: 1 hour
- **Total: ~6-7 hours**

---

## 🆘 Need Help?

I can help you with:
1. Creating remaining Sequelize models
2. Writing migration files
3. Updating routes
4. Creating admin settings UI
5. Testing everything

**Just ask!** 🚀

---

**Ready to start?** Follow `IMPLEMENTATION_STEPS.md` for detailed instructions.
