# 🚀 SQL Server Express Setup Guide

## ✅ Why SQL Server is Better for Your Project

### **Advantages:**
1. ✅ **Native Windows Integration** - Best performance on Windows
2. ✅ **Better Security** - Enterprise-grade security for financial apps
3. ✅ **Superior Performance** - Faster complex queries
4. ✅ **Free Express Edition** - Perfect for your needs
5. ✅ **Excellent Tools** - SQL Server Management Studio (SSMS)
6. ✅ **Better for VPS** - Lower memory usage, better optimization
7. ✅ **JSON Support** - Native JSON functions
8. ✅ **Stored Procedures** - More powerful than MySQL

---

## 🔧 Step-by-Step Setup

### **Step 1: Enable SQL Server Services**

1. Press `Win + R`, type `services.msc`, press Enter
2. Find these services:
   - **SQL Server (SQLEXPRESS)** - Right-click → Start
   - **SQL Server Browser** - Right-click → Start → Properties → Startup type: Automatic

### **Step 2: Enable TCP/IP Protocol**

1. Press `Win + R`, type `SQLServerManager15.msc` (or search "SQL Server Configuration Manager")
2. Expand **SQL Server Network Configuration**
3. Click **Protocols for SQLEXPRESS**
4. Right-click **TCP/IP** → Enable
5. Right-click **TCP/IP** → Properties
6. Go to **IP Addresses** tab
7. Scroll to **IPALL** section
8. Set **TCP Port** to `1433`
9. Click OK
10. Restart SQL Server service

### **Step 3: Enable SQL Server Authentication**

1. Open **SQL Server Management Studio (SSMS)**
   - If not installed, download from: https://aka.ms/ssmsfullsetup
2. Connect to `localhost\SQLEXPRESS` (Windows Authentication)
3. Right-click server name → Properties
4. Go to **Security** page
5. Select **SQL Server and Windows Authentication mode**
6. Click OK
7. Restart SQL Server service

### **Step 4: Set SA Password**

In SSMS, run this query:
```sql
ALTER LOGIN sa ENABLE;
ALTER LOGIN sa WITH PASSWORD = 'YourStrongPassword123!';
```

### **Step 5: Update .env File**

Edit `backend/.env`:
```env
DB_HOST=localhost
DB_PORT=1433
DB_INSTANCE=SQLEXPRESS
DB_USERNAME=sa
DB_PASSWORD=YourStrongPassword123!
DB_NAME=blockdigit_wallet
```

---

## 🧪 Test Connection

```bash
cd backend
npm run db:test
```

You should see:
```
✅ SQL Server connection successful!
✅ Database created successfully!
✅ Query test passed!
🎉 All tests passed! SQL Server is ready.
```

---

## 🚀 Next Steps

Once connection test passes:

```bash
# 1. Create all tables
npm run db:sync

# 2. Create super admin
npm run db:seed:admin

# 3. Start server
npm run dev
```

---

## 🆘 Troubleshooting

### **"Failed to connect to localhost\SQLEXPRESS"**
**Solution:**
1. Start SQL Server service: `services.msc` → SQL Server (SQLEXPRESS) → Start
2. Start SQL Server Browser service
3. Enable TCP/IP protocol (see Step 2 above)

### **"Login failed for user 'sa'"**
**Solution:**
1. Enable SQL Server Authentication (see Step 3 above)
2. Enable SA login and set password (see Step 4 above)
3. Restart SQL Server service

### **"Instance not found"**
**Solution:**
1. Verify instance name in SQL Server Configuration Manager
2. Start SQL Server Browser service
3. Check firewall settings (allow port 1433)

### **"TCP/IP is disabled"**
**Solution:**
1. Open SQL Server Configuration Manager
2. Enable TCP/IP protocol (see Step 2 above)
3. Restart SQL Server service

---

## 📊 SQL Server vs MySQL Comparison

| Feature | SQL Server Express | MySQL |
|---------|-------------------|-------|
| **Windows Performance** | ⭐⭐⭐⭐⭐ Excellent | ⭐⭐⭐ Good |
| **Security** | ⭐⭐⭐⭐⭐ Enterprise | ⭐⭐⭐ Good |
| **Transaction Handling** | ⭐⭐⭐⭐⭐ ACID | ⭐⭐⭐⭐ Good |
| **Complex Queries** | ⭐⭐⭐⭐⭐ Fast | ⭐⭐⭐ Moderate |
| **JSON Support** | ⭐⭐⭐⭐⭐ Native | ⭐⭐⭐⭐ Good |
| **Stored Procedures** | ⭐⭐⭐⭐⭐ Powerful | ⭐⭐⭐ Basic |
| **Management Tools** | ⭐⭐⭐⭐⭐ SSMS | ⭐⭐⭐ Workbench |
| **VPS Deployment** | ⭐⭐⭐⭐⭐ Optimized | ⭐⭐⭐⭐ Good |
| **Memory Usage** | 512MB - 1GB | 256MB - 512MB |
| **Database Size Limit** | 10GB (Express) | Unlimited |
| **Cost** | FREE | FREE |

---

## 🌐 VPS Deployment

### **SQL Server on Windows VPS:**

**Requirements:**
- Windows Server 2016 or later
- 2GB RAM minimum (4GB recommended)
- 10GB storage
- Port 1433 open

**Installation:**
1. Download SQL Server Express from Microsoft
2. Install with default settings
3. Enable TCP/IP and SQL Authentication
4. Configure firewall to allow port 1433
5. Set strong SA password
6. Deploy your application

**Benefits:**
- ✅ Native Windows integration
- ✅ Better performance
- ✅ Enterprise security
- ✅ Easy management with SSMS
- ✅ Automatic backups
- ✅ Better monitoring tools

---

## 📝 Quick Commands

```bash
# Test connection
npm run db:test

# Create tables
npm run db:sync

# Create admin
npm run db:seed:admin

# Start server
npm run dev

# Check SQL Server status
services.msc → SQL Server (SQLEXPRESS)
```

---

## ✅ Checklist

- [ ] SQL Server service running
- [ ] SQL Server Browser running
- [ ] TCP/IP protocol enabled
- [ ] Port 1433 configured
- [ ] SQL Authentication enabled
- [ ] SA password set
- [ ] .env file updated
- [ ] Connection test passed
- [ ] Database created
- [ ] Tables synced
- [ ] Server running

---

**Status**: Ready to configure SQL Server  
**Next**: Follow steps above to enable SQL Server

---

**Need Help?** Check the troubleshooting section or review the SQL Server Configuration Manager settings.
