# 🔧 SQL Server on Linux VPS - Troubleshooting Guide

## 🚨 Current Issue
SQL Server is not responding to connections. Error: "Login timeout expired" + "TCP Provider: Error code 0x2AFA"

---

## ✅ Step 1: Check if SQL Server is Installed

```bash
# Check if SQL Server is installed
systemctl list-units --type=service | grep mssql

# Or check the service directly
systemctl status mssql-server
```

---

## 📦 Step 2: Install SQL Server on Linux (if not installed)

### For Ubuntu 20.04/22.04

```bash
# Import the public repository GPG keys
wget -qO- https://packages.microsoft.com/keys/microsoft.asc | sudo apt-key add -

# Add SQL Server repository
sudo add-apt-repository "$(wget -qO- https://packages.microsoft.com/config/ubuntu/20.04/mssql-server-2022.list)"

# Update package list
sudo apt-get update

# Install SQL Server
sudo apt-get install -y mssql-server

# Run setup and choose edition
sudo /opt/mssql/bin/mssql-conf setup
# Choose: 2) Developer (free, no production use rights)
# Set SA password: BlockDigit121
```

---

## 🚀 Step 3: Start SQL Server Service

```bash
# Start SQL Server
sudo systemctl start mssql-server

# Enable on boot
sudo systemctl enable mssql-server

# Check status
sudo systemctl status mssql-server

# Should show: Active: active (running)
```

---

## 🔧 Step 4: Install SQL Server Command-Line Tools

```bash
# Add Microsoft repository for tools
curl https://packages.microsoft.com/keys/microsoft.asc | sudo apt-key add -
curl https://packages.microsoft.com/config/ubuntu/20.04/prod.list | sudo tee /etc/apt/sources.list.d/mssql-release.list

# Update and install
sudo apt-get update
sudo ACCEPT_EULA=Y apt-get install -y mssql-tools unixodbc-dev

# Add to PATH
echo 'export PATH="$PATH:/opt/mssql-tools/bin"' >> ~/.bashrc
source ~/.bashrc
```

---

## 🔐 Step 5: Test Connection

```bash
# Test with SA account (no instance name on Linux)
sqlcmd -S localhost -U sa -P 'BlockDigit121'

# If successful, you'll see:
# 1>
```

---

## 🗄️ Step 6: Create Database and User

```bash
# Connect to SQL Server
sqlcmd -S localhost -U sa -P 'BlockDigit121'
```

```sql
-- Create database
CREATE DATABASE blockdigit_wallet;
GO

-- Create login
CREATE LOGIN blockdigit_user WITH PASSWORD = 'BlockDigit121';
GO

-- Switch to database
USE blockdigit_wallet;
GO

-- Create user
CREATE USER blockdigit_user FOR LOGIN blockdigit_user;
GO

-- Grant permissions
ALTER ROLE db_owner ADD MEMBER blockdigit_user;
GO

-- Verify database
SELECT name FROM sys.databases WHERE name = 'blockdigit_wallet';
GO

-- Verify user
SELECT name FROM sys.database_principals WHERE name = 'blockdigit_user';
GO

EXIT
```

---

## ⚙️ Step 7: Enable TCP/IP (if needed)

```bash
# SQL Server on Linux uses TCP/IP by default on port 1433
# Check if port is listening
sudo netstat -tuln | grep 1433

# Or
sudo ss -tuln | grep 1433

# Should show: tcp   0   0 0.0.0.0:1433   0.0.0.0:*   LISTEN
```

---

## 🔥 Step 8: Configure Firewall

```bash
# Allow SQL Server port
sudo ufw allow 1433/tcp

# Check firewall status
sudo ufw status
```

---

## 📝 Step 9: Update .env File

```bash
cd /var/www/blockdigit-wallet/backend
nano .env
```

**Important: On Linux SQL Server, NO instance name is used!**

```env
# DATABASE - SQL SERVER ON LINUX
DB_HOST=localhost
DB_PORT=1433
DB_INSTANCE=
DB_USERNAME=blockdigit_user
DB_PASSWORD=BlockDigit121
DB_NAME=blockdigit_wallet
DB_DIALECT=mssql
```

**Or use connection string format:**

```env
DB_HOST=localhost
DB_PORT=1433
DB_USERNAME=blockdigit_user
DB_PASSWORD=BlockDigit121
DB_NAME=blockdigit_wallet
```

---

## ✅ Step 10: Test Node.js Connection

```bash
cd /var/www/blockdigit-wallet/backend

# Test database connection
npm run db:test

# Should show: ✅ SQL Server Connected Successfully
```

---

## 🌱 Step 11: Seed Database

```bash
# Create tables
npm run db:sync

# Seed all data
npm run db:seed:all
```

---

## 🔍 Troubleshooting Commands

### Check SQL Server Status
```bash
# Service status
sudo systemctl status mssql-server

# View logs
sudo journalctl -u mssql-server -n 50

# Or
sudo tail -f /var/opt/mssql/log/errorlog
```

### Restart SQL Server
```bash
sudo systemctl restart mssql-server
```

### Check Port Listening
```bash
# Check if SQL Server is listening on port 1433
sudo netstat -tuln | grep 1433
sudo ss -tuln | grep 1433
```

### Test Connection
```bash
# Test SA connection
sqlcmd -S localhost -U sa -P 'BlockDigit121' -Q "SELECT @@VERSION"

# Test user connection
sqlcmd -S localhost -U blockdigit_user -P 'BlockDigit121' -d blockdigit_wallet -Q "SELECT DB_NAME()"
```

### Check SQL Server Configuration
```bash
# Show configuration
sudo /opt/mssql/bin/mssql-conf list

# Show network settings
sudo /opt/mssql/bin/mssql-conf get network
```

---

## 🚨 Common Issues & Solutions

### Issue 1: Service won't start
```bash
# Check error logs
sudo journalctl -u mssql-server -n 100

# Common fix: Reset SA password
sudo /opt/mssql/bin/mssql-conf set-sa-password
# Enter: BlockDigit121

# Restart
sudo systemctl restart mssql-server
```

### Issue 2: Connection timeout
```bash
# Ensure service is running
sudo systemctl status mssql-server

# Check if port is open
sudo ufw allow 1433/tcp
sudo ufw reload

# Restart SQL Server
sudo systemctl restart mssql-server
```

### Issue 3: Login failed
```bash
# Reset SA password
sudo /opt/mssql/bin/mssql-conf set-sa-password

# Or recreate user
sqlcmd -S localhost -U sa -P 'BlockDigit121' -Q "DROP LOGIN blockdigit_user; CREATE LOGIN blockdigit_user WITH PASSWORD = 'BlockDigit121';"
```

---

## 📊 Quick Verification Script

```bash
#!/bin/bash
echo "=== SQL Server Health Check ==="

echo "1. Service Status:"
sudo systemctl status mssql-server | grep Active

echo "2. Port Listening:"
sudo netstat -tuln | grep 1433

echo "3. Connection Test:"
sqlcmd -S localhost -U sa -P 'BlockDigit121' -Q "SELECT @@VERSION" -h -1

echo "4. Database Check:"
sqlcmd -S localhost -U sa -P 'BlockDigit121' -Q "SELECT name FROM sys.databases WHERE name = 'blockdigit_wallet'" -h -1

echo "=== Health Check Complete ==="
```

Save as `check_sql.sh`, make executable: `chmod +x check_sql.sh`, run: `./check_sql.sh`

---

## 🎯 Summary of Commands for Your VPS

```bash
# 1. Check if SQL Server is running
sudo systemctl status mssql-server

# 2. If not installed, install it
sudo apt-get update
sudo apt-get install -y mssql-server
sudo /opt/mssql/bin/mssql-conf setup

# 3. Start the service
sudo systemctl start mssql-server
sudo systemctl enable mssql-server

# 4. Install tools
sudo ACCEPT_EULA=Y apt-get install -y mssql-tools
echo 'export PATH="$PATH:/opt/mssql-tools/bin"' >> ~/.bashrc
source ~/.bashrc

# 5. Test connection
sqlcmd -S localhost -U sa -P 'BlockDigit121'

# 6. Create database (run SQL commands from Step 6)

# 7. Update .env (no instance name!)
# DB_HOST=localhost
# DB_PORT=1433
# DB_INSTANCE=
# DB_USERNAME=blockdigit_user
# DB_PASSWORD=BlockDigit121

# 8. Test Node.js connection
cd /var/www/blockdigit-wallet/backend
npm run db:test

# 9. Seed database
npm run db:sync
npm run db:seed:all
```

---

**🎉 After following these steps, your SQL Server should be working on Linux VPS!**
