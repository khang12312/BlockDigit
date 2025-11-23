# 🚀 MySQL Installation Guide for Windows

## Option 1: Quick Install (Recommended)

### **Using Chocolatey Package Manager**

1. **Install Chocolatey** (if not already installed)
   - Open PowerShell as Administrator
   - Run:
   ```powershell
   Set-ExecutionPolicy Bypass -Scope Process -Force; [System.Net.ServicePointManager]::SecurityProtocol = [System.Net.ServicePointManager]::SecurityProtocol -bor 3072; iex ((New-Object System.Net.WebClient).DownloadString('https://community.chocolatey.org/install.ps1'))
   ```

2. **Install MySQL**
   ```powershell
   choco install mysql
   ```

3. **Start MySQL Service**
   ```powershell
   net start MySQL80
   ```

---

## Option 2: Manual Install

### **Download MySQL Installer**

1. Go to: https://dev.mysql.com/downloads/mysql/
2. Download **MySQL Installer for Windows**
3. Run the installer
4. Choose **Developer Default** or **Server only**
5. Follow the installation wizard
6. Set root password (remember this!)
7. Complete installation

### **Start MySQL Service**
```powershell
net start MySQL80
```

---

## Option 3: Use XAMPP (Easiest for Development)

### **Download XAMPP**

1. Go to: https://www.apachefriends.org/
2. Download XAMPP for Windows
3. Install XAMPP
4. Open XAMPP Control Panel
5. Start **MySQL** module

**Note:** If using XAMPP, update your `.env` file:
```env
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USERNAME=root
DB_PASSWORD=
DB_NAME=blockdigit_wallet
```

---

## Verify Installation

Run this command to check if MySQL is installed:
```powershell
mysql --version
```

You should see something like:
```
mysql  Ver 8.0.xx for Win64 on x86_64
```

---

## Test Connection

Once MySQL is installed, run:
```bash
cd backend
node src/scripts/testConnection.js
```

This will:
- ✅ Test MySQL connection
- ✅ Create database if needed
- ✅ Verify everything is working

---

## Common Issues

### **"MySQL service not found"**
- Install MySQL first
- Or start XAMPP MySQL module

### **"Access denied for user 'root'"**
- Check your password in `.env` file
- Default XAMPP password is empty

### **"Can't connect to MySQL server"**
- Make sure MySQL service is running
- Check if port 3306 is available

---

## Quick Setup Commands

After MySQL is installed:

```bash
# 1. Test connection
cd backend
node src/scripts/testConnection.js

# 2. Sync database (create tables)
npm run db:sync

# 3. Create super admin
npm run db:seed:admin

# 4. Start server
npm run dev
```

---

## 🎉 Ready!

Once MySQL is installed and running, you're ready to continue with the setup!
