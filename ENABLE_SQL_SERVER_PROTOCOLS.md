# 🔧 Enable SQL Server Protocols

## ⚠️ Current Issue

SQL Server is running but **protocols are disabled**. We need to enable either:
- **Named Pipes** (easiest for local development)
- **TCP/IP** (required for network/VPS)

---

## ✅ Solution: Enable Named Pipes (5 minutes)

### **Step 1: Open SQL Server Configuration Manager**

1. Press `Win + R`
2. Type: `SQLServerManager15.msc` (or search "SQL Server Configuration Manager")
3. Press Enter

### **Step 2: Enable Named Pipes**

1. Expand **SQL Server Network Configuration**
2. Click **Protocols for SQLEXPRESS**
3. Right-click **Named Pipes** → **Enable**
4. Right-click **TCP/IP** → **Enable** (optional but recommended)

### **Step 3: Configure TCP/IP (if enabled)**

1. Right-click **TCP/IP** → **Properties**
2. Go to **IP Addresses** tab
3. Scroll to **IPALL** section
4. Set **TCP Port** to `1433`
5. Click OK

### **Step 4: Restart SQL Server**

1. In SQL Server Configuration Manager
2. Click **SQL Server Services** (left panel)
3. Right-click **SQL Server (SQLEXPRESS)**
4. Click **Restart**

---

## 🧪 Test Connection

After restarting SQL Server:

```bash
cd backend
npm run db:test
```

You should see:
```
✅ Connected successfully!
✅ Database created!
✅ All tests passed!
```

---

## 📸 Visual Guide

### **SQL Server Configuration Manager:**
```
SQL Server Configuration Manager
├── SQL Server Network Configuration
│   └── Protocols for SQLEXPRESS
│       ├── Shared Memory (Enabled)
│       ├── Named Pipes (Enable this!)
│       └── TCP/IP (Enable this!)
└── SQL Server Services
    └── SQL Server (SQLEXPRESS) (Restart after enabling)
```

---

## 🆘 If Configuration Manager Won't Open

### **Alternative Method: Using PowerShell**

Run PowerShell as Administrator:

```powershell
# Enable Named Pipes
Set-ItemProperty -Path "HKLM:\SOFTWARE\Microsoft\Microsoft SQL Server\MSSQL15.SQLEXPRESS\MSSQLServer\SuperSocketNetLib\Np" -Name "Enabled" -Value 1

# Enable TCP/IP
Set-ItemProperty -Path "HKLM:\SOFTWARE\Microsoft\Microsoft SQL Server\MSSQL15.SQLEXPRESS\MSSQLServer\SuperSocketNetLib\Tcp" -Name "Enabled" -Value 1

# Restart SQL Server
Restart-Service -Name "MSSQL`$SQLEXPRESS"

Write-Host "✅ Protocols enabled! Run: npm run db:test"
```

---

## 🎯 Why This is Needed

**SQL Server Express** by default only enables:
- ✅ Shared Memory (local only, limited)
- ❌ Named Pipes (disabled)
- ❌ TCP/IP (disabled)

**For your app to connect**, you need:
- ✅ Named Pipes (for local development)
- ✅ TCP/IP (for VPS deployment)

---

## ✅ Checklist

- [ ] Open SQL Server Configuration Manager
- [ ] Enable Named Pipes
- [ ] Enable TCP/IP
- [ ] Set TCP Port to 1433
- [ ] Restart SQL Server service
- [ ] Run `npm run db:test`
- [ ] See success message

---

## 🚀 After Success

Once connection test passes:

```bash
# Create all tables
npm run db:sync

# Start server
npm run dev
```

---

**This is a ONE-TIME setup!** Once protocols are enabled, they stay enabled.

---

**Need Help?** 
- Screenshot the SQL Server Configuration Manager
- Or run the PowerShell script above as Administrator
