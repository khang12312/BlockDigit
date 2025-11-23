# 🔧 Fix SQL Server Connection - SIMPLE STEPS

## ⚠️ Issue Found
Your SQL Server is **version 2022 (MSSQL16)** and protocols are disabled.

---

## ✅ SOLUTION (Choose ONE method)

### **Method 1: SQL Server Configuration Manager** (EASIEST - 2 minutes)

1. **Open Configuration Manager:**
   - Press `Win + S` (search)
   - Type: `SQL Server Configuration Manager`
   - Click to open

2. **Enable Protocols:**
   - Click: `SQL Server Network Configuration`
   - Click: `Protocols for SQLEXPRESS`
   - Right-click `Named Pipes` → Click `Enable`
   - Right-click `TCP/IP` → Click `Enable`

3. **Restart SQL Server:**
   - Click: `SQL Server Services` (left side)
   - Right-click: `SQL Server (SQLEXPRESS)`
   - Click: `Restart`

4. **Test:**
   ```bash
   npm run db:test
   ```

---

### **Method 2: PowerShell** (FASTEST - 30 seconds)

1. **Open PowerShell as Administrator:**
   - Press `Win + X`
   - Click: `Windows PowerShell (Admin)`

2. **Run these commands:**
   ```powershell
   # Enable Named Pipes
   Set-ItemProperty -Path "HKLM:\SOFTWARE\Microsoft\Microsoft SQL Server\MSSQL16.SQLEXPRESS\MSSQLServer\SuperSocketNetLib\Np" -Name "Enabled" -Value 1

   # Enable TCP/IP
   Set-ItemProperty -Path "HKLM:\SOFTWARE\Microsoft\Microsoft SQL Server\MSSQL16.SQLEXPRESS\MSSQLServer\SuperSocketNetLib\Tcp" -Name "Enabled" -Value 1

   # Restart SQL Server
   Restart-Service -Name "MSSQL`$SQLEXPRESS"
   ```

3. **Test:**
   ```bash
   npm run db:test
   ```

---

### **Method 3: Registry Editor** (ALTERNATIVE)

1. **Open Registry:**
   - Press `Win + R`
   - Type: `regedit`
   - Press Enter

2. **Navigate to:**
   ```
   HKEY_LOCAL_MACHINE\SOFTWARE\Microsoft\Microsoft SQL Server\MSSQL16.SQLEXPRESS\MSSQLServer\SuperSocketNetLib\Np
   ```

3. **Enable Named Pipes:**
   - Double-click `Enabled`
   - Change value to `1`
   - Click OK

4. **Enable TCP/IP:**
   - Navigate to: `...\SuperSocketNetLib\Tcp`
   - Double-click `Enabled`
   - Change value to `1`
   - Click OK

5. **Restart SQL Server:**
   - Press `Win + R`
   - Type: `services.msc`
   - Find: `SQL Server (SQLEXPRESS)`
   - Right-click → Restart

6. **Test:**
   ```bash
   npm run db:test
   ```

---

## 🎯 What You'll See After Success

```
🔍 Testing SQL Server Connection...

1️⃣ Testing SQL Server connection...
   Attempt 1/4...
✅ Connected successfully with method 1!

2️⃣ Checking if database exists...
✅ Database created successfully!

3️⃣ Testing database connection...
✅ Database connection successful!

4️⃣ Testing query execution...
✅ Query test passed! Result: 2

🎉 All tests passed! SQL Server is ready.

📝 Next steps:
   1. Run: npm run db:sync (to create tables)
   2. Run: npm run db:seed:admin (to create super admin)
   3. Run: npm run dev (to start server)
```

---

## 🚀 After Connection Works

```bash
# Create all 16 database tables
npm run db:sync

# Start the server
npm run dev
```

---

## 💡 Why This is Needed

SQL Server Express disables network protocols by default for security.
Your app needs **Named Pipes** or **TCP/IP** to connect.

This is a **ONE-TIME setup** - once enabled, it stays enabled!

---

## ✅ Quick Checklist

- [ ] Open SQL Server Configuration Manager
- [ ] Enable Named Pipes protocol
- [ ] Enable TCP/IP protocol  
- [ ] Restart SQL Server service
- [ ] Run `npm run db:test`
- [ ] See success message ✅

---

**Recommended**: Use **Method 1** (Configuration Manager) - it's the easiest and most reliable!
