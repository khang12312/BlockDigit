# 🚀 VPS Setup & Database Seeding Commands

## 📋 Prerequisites
- VPS with Windows Server or Linux
- Node.js 18+ installed
- SQL Server installed (or MySQL if preferred)
- Git installed

---

## 🔧 Step 1: Initial VPS Setup

### Connect to VPS
```bash
# SSH into your VPS
ssh username@72.60.108.166

# Or use your VPS credentials
```

### Install Node.js (if not installed)
```bash
# For Ubuntu/Debian
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# Verify installation
node --version
npm --version
```

### Install Git (if not installed)
```bash
# For Ubuntu/Debian
sudo apt-get update
sudo apt-get install git -y
```

---

## 📦 Step 2: Clone & Setup Project

```bash
# Navigate to web directory
cd /var/www

# Clone repository (replace with your repo URL)
git clone <your-repository-url> blockdigit-wallet
cd blockdigit-wallet

# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

---

## 🗄️ Step 3: SQL Server Database Setup

### Start SQL Server Services

```powershell
# For SQL Server Express (most common)
net start "SQL Server (SQLEXPRESS)"
net start "SQL Server Browser"

# Or for full SQL Server
net start MSSQLSERVER
net start SQLBrowser
```

### Enable TCP/IP Protocol

```powershell
# Open SQL Server Configuration Manager
# Or use PowerShell to enable TCP/IP
sqlcmd -S localhost\SQLEXPRESS -Q "EXEC sp_configure 'remote access', 1; RECONFIGURE;"
```

### Create Database and User

```powershell
# Connect to SQL Server using sqlcmd
sqlcmd -S localhost\SQLEXPRESS -U sa -P YourSAPassword

# Or use Windows Authentication
sqlcmd -S localhost\SQLEXPRESS -E
```

```sql
-- Create database
CREATE DATABASE blockdigit_wallet;
GO

-- Create login
CREATE LOGIN blockdigit_user WITH PASSWORD = 'BlockDigit@2025!';
GO

-- Use the database
USE blockdigit_wallet;
GO

-- Create user and grant permissions
CREATE USER blockdigit_user FOR LOGIN blockdigit_user;
GO

ALTER ROLE db_owner ADD MEMBER blockdigit_user;
GO

-- Verify
SELECT name FROM sys.databases WHERE name = 'blockdigit_wallet';
GO

EXIT
```

### Enable SQL Server Authentication (if needed)

```powershell
# Open Registry Editor or use SQL Server Management Studio (SSMS)
# Set LoginMode to Mixed Authentication (SQL Server and Windows)
# Restart SQL Server service after changing
net stop "SQL Server (SQLEXPRESS)"
net start "SQL Server (SQLEXPRESS)"
```

---

## ⚙️ Step 4: Configure Environment Variables

```bash
# Navigate to backend directory
cd /var/www/blockdigit-wallet/backend

# Create/edit .env file
nano .env
```

### Production .env Configuration for SQL Server

```env
# =================================
# SERVER CONFIGURATION
# =================================
NODE_ENV=production
PORT=5000
API_VERSION=v1
FRONTEND_URL=http://72.60.108.166:3000

# =================================
# DATABASE - SQL SERVER (MSSQL)
# =================================
DB_HOST=localhost
DB_PORT=1433
DB_INSTANCE=SQLEXPRESS
DB_USERNAME=blockdigit_user
DB_PASSWORD=BlockDigit@2025!
DB_NAME=blockdigit_wallet
DB_DIALECT=mssql

# =================================
# SECURITY & AUTHENTICATION
# =================================
JWT_SECRET=f76e75f3488469118a6755c579a08b1bc2710cb1c46f96bf3f482928b3aedbf2
JWT_REFRESH_SECRET=7a298863e23a70f7dcb355c1bea92dab38575cb39921421a2652ba92d8b50f5e
ENCRYPTION_KEY=7f4a0a5742cbad30b7fc5bf13bb0fa56562f5093e2ac4460d9957007882b68eb
BCRYPT_ROUNDS=12

# =================================
# EMAIL SERVICE - GMAIL SMTP
# =================================
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=noreplyblockdigit@gmail.com
SMTP_PASS=kbmg heas bueb euxz
EMAIL_FROM=noreplyblockdigit@gmail.com

# =================================
# FILE STORAGE
# =================================
STORAGE_TYPE=local
UPLOAD_PATH=uploads
MAX_FILE_SIZE=5242880
ALLOWED_FILE_TYPES=image/jpeg,image/png,image/jpg,application/pdf

# =================================
# API CONFIGURATION
# =================================
API_RATE_LIMIT=1000
CORS_ORIGIN=http://72.60.108.166:3000,https://72.60.108.166:3000
BACKEND_URL=http://72.60.108.166:5000
```

Save and exit (Ctrl+X, then Y, then Enter)

---

## 🌱 Step 5: Database Seeding Commands

### Test Database Connection First
```bash
cd /var/www/blockdigit-wallet/backend
npm run db:test
```

### Create Database Tables
```bash
npm run db:sync
```

### Seed Database (Complete Setup)

#### 1. Create Super Admin
```bash
npm run db:seed:admin
```
**Default Admin Credentials:**
- Email: `admin@blockdigit.com`
- Password: `Admin@BlockDigit2025!`

#### 2. Seed Mining Packages
```bash
npm run db:seed:mining
```
**Creates 5 mining packages:**
- $50 - Basic Package
- $100 - Standard Package
- $200 - Premium Package
- $350 - Elite Package
- $500 - Ultimate Package

#### 3. Seed All Data (One Command)
```bash
npm run db:seed:all
```
**This seeds:**
- Admin account
- Mining packages
- Staking pools
- System settings
- Conversion rates

---

## 🚀 Step 6: Start Services

### Option A: Development Mode (Testing)
```bash
# Terminal 1 - Backend
cd /var/www/blockdigit-wallet/backend
npm run dev

# Terminal 2 - Frontend (new terminal)
cd /var/www/blockdigit-wallet/frontend
npm run dev
```

### Option B: Production Mode with PM2 (Recommended)

```bash
# Install PM2 globally
sudo npm install -g pm2

# Start Backend
cd /var/www/blockdigit-wallet/backend
pm2 start src/server.js --name "blockdigit-backend"

# Start Frontend
cd /var/www/blockdigit-wallet/frontend
npm run build
pm2 start npm --name "blockdigit-frontend" -- start

# Save PM2 configuration
pm2 save

# Setup PM2 to start on boot
pm2 startup
# Follow the command it provides

# View logs
pm2 logs blockdigit-backend
pm2 logs blockdigit-frontend

# Monitor processes
pm2 monit

# Restart services
pm2 restart all

# Stop services
pm2 stop all
```

---

## 🔥 Step 7: Setup Firewall

```bash
# Allow necessary ports
sudo ufw allow 22/tcp      # SSH
sudo ufw allow 80/tcp      # HTTP
sudo ufw allow 443/tcp     # HTTPS
sudo ufw allow 3000/tcp    # Frontend
sudo ufw allow 5000/tcp    # Backend

# Enable firewall
sudo ufw enable

# Check status
sudo ufw status
```

---

## 🌐 Step 8: Setup Nginx (Optional but Recommended)

```bash
# Install Nginx
sudo apt-get install nginx -y

# Create Nginx configuration
sudo nano /etc/nginx/sites-available/blockdigit
```

### Nginx Configuration
```nginx
server {
    listen 80;
    server_name 72.60.108.166 blockdigit.io www.blockdigit.io;

    # Frontend
    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }

    # Backend API
    location /api {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }

    # Health check
    location /health {
        proxy_pass http://localhost:5000/health;
    }

    client_max_body_size 20M;
}
```

```bash
# Enable site
sudo ln -s /etc/nginx/sites-available/blockdigit /etc/nginx/sites-enabled/

# Test Nginx configuration
sudo nginx -t

# Restart Nginx
sudo systemctl restart nginx

# Enable Nginx on boot
sudo systemctl enable nginx
```

---

## 🔐 Step 9: Setup SSL (Optional)

```bash
# Install Certbot
sudo apt-get install certbot python3-certbot-nginx -y

# Get SSL certificate
sudo certbot --nginx -d blockdigit.io -d www.blockdigit.io

# Auto-renewal test
sudo certbot renew --dry-run
```

---

## ✅ Step 10: Verify Installation

### Check Services
```bash
# Check PM2 processes
pm2 status

# Check Nginx
sudo systemctl status nginx

# Check database
mysql -u blockdigit_user -p blockdigit_wallet -e "SHOW TABLES;"
```

### Test API Endpoints
```bash
# Health check
curl http://localhost:5000/health

# Get mining packages
curl http://localhost:5000/api/v1/mining/packages

# Test admin login
curl -X POST http://localhost:5000/api/v1/admin/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@blockdigit.com","password":"Admin@BlockDigit2025!"}'
```

---

## 🔄 Step 11: Maintenance Commands

### Update Application
```bash
cd /var/www/blockdigit-wallet
git pull origin main

# Update backend
cd backend
npm install
pm2 restart blockdigit-backend

# Update frontend
cd ../frontend
npm install
npm run build
pm2 restart blockdigit-frontend
```

### Database Backup
```powershell
# SQL Server backup
sqlcmd -S localhost\SQLEXPRESS -U blockdigit_user -P BlockDigit@2025! -Q "BACKUP DATABASE blockdigit_wallet TO DISK = 'C:\Backups\blockdigit_wallet_backup.bak' WITH FORMAT;"

# Restore backup
sqlcmd -S localhost\SQLEXPRESS -U blockdigit_user -P BlockDigit@2025! -Q "RESTORE DATABASE blockdigit_wallet FROM DISK = 'C:\Backups\blockdigit_wallet_backup.bak' WITH REPLACE;"
```

### View Logs
```bash
# PM2 logs
pm2 logs blockdigit-backend --lines 100
pm2 logs blockdigit-frontend --lines 100

# Nginx logs
sudo tail -f /var/log/nginx/access.log
sudo tail -f /var/log/nginx/error.log
```

### Reset Database (Careful!)
```bash
cd /var/www/blockdigit-wallet/backend
npm run db:reset
npm run db:sync
npm run db:seed:all
```

---

## 📊 Quick Reference

### Essential Commands
```bash
# Start services
pm2 start all

# Stop services
pm2 stop all

# Restart services
pm2 restart all

# View status
pm2 status

# View logs
pm2 logs

# Seed database
npm run db:seed:all

# Test connection
npm run db:test
```

---

## 🆘 Troubleshooting

### Backend won't start
```bash
# Check logs
pm2 logs blockdigit-backend

# Check database connection
cd /var/www/blockdigit-wallet/backend
npm run db:test

# Restart service
pm2 restart blockdigit-backend
```

### Frontend won't start
```bash
# Check logs
pm2 logs blockdigit-frontend

# Rebuild
cd /var/www/blockdigit-wallet/frontend
npm run build
pm2 restart blockdigit-frontend
```

### Database connection error
```powershell
# Check SQL Server is running
net start | findstr "SQL Server"

# Test connection
sqlcmd -S localhost\SQLEXPRESS -U blockdigit_user -P BlockDigit@2025!

# Check .env file (Windows)
type C:\path\to\blockdigit-wallet\backend\.env | findstr DB_

# Or on Linux VPS with SQL Server
cat /var/www/blockdigit-wallet/backend/.env | grep DB_
```

---

## 🎯 Access URLs

- **Frontend**: http://72.60.108.166:3000
- **Backend API**: http://72.60.108.166:5000/api/v1
- **Health Check**: http://72.60.108.166:5000/health
- **Admin Panel**: http://72.60.108.166:3000/admin

---

## 🔑 Default Credentials

### Super Admin
- Email: `admin@blockdigit.com`
- Password: `Admin@BlockDigit2025!`

### Test User (if seeded)
- Email: `testuser@example.com`
- Password: `Test123!@#`

---

**🎉 Your Block Digit Wallet is now deployed on VPS!**

For support, check the logs or contact the development team.
