# 🚀 VPS Ubuntu Setup Guide - Block Digit Wallet

Complete setup guide for deploying Block Digit Wallet on Ubuntu VPS.

---

## 📋 Prerequisites

- Ubuntu 20.04+ VPS
- Root or sudo access
- Domain name (optional, for SSL)
- At least 2GB RAM recommended
- 20GB+ disk space

---

## Step 1: Initial Server Setup

### Update System
```bash
sudo apt update && sudo apt upgrade -y
```

### Install Essential Tools
```bash
sudo apt install -y curl wget git build-essential software-properties-common
```

### Create Non-Root User (Optional but Recommended)
```bash
# Create user
sudo adduser blockdigit

# Add to sudo group
sudo usermod -aG sudo blockdigit

# Switch to new user
su - blockdigit
```

---

## Step 2: Install Node.js 18+

### Using NodeSource Repository (Recommended)
```bash
# Install Node.js 18.x
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# Verify installation
node --version  # Should show v18.x.x or higher
npm --version
```

### Alternative: Using NVM
```bash
# Install NVM
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash

# Reload shell
source ~/.bashrc

# Install Node.js 18
nvm install 18
nvm use 18
nvm alias default 18
```

---

## Step 3: Install SQL Server on Ubuntu

### Option A: SQL Server 2022 (Recommended)

```bash
# Import Microsoft GPG key
curl https://packages.microsoft.com/keys/microsoft.asc | sudo apt-key add -

# Add Microsoft repository
curl https://packages.microsoft.com/config/ubuntu/20.04/mssql-server-2022.list | sudo tee /etc/apt/sources.list.d/mssql-server.list

# Update package list
sudo apt update

# Install SQL Server
sudo apt install -y mssql-server

# Run setup
sudo /opt/mssql/bin/mssql-conf setup

# Follow prompts:
# - Choose edition: 2 (Express - Free)
# - Accept license: Yes
# - Set SA password: BlockDigit121
```

### Configure SQL Server
```bash
# Enable SQL Server to start on boot
sudo systemctl enable mssql-server

# Start SQL Server
sudo systemctl start mssql-server

# Check status
sudo systemctl status mssql-server

# Configure firewall (if enabled)
sudo ufw allow 1433/tcp
```

### Install SQL Server Command Line Tools (Optional)
```bash
# Add repository
curl https://packages.microsoft.com/config/ubuntu/20.04/prod.list | sudo tee /etc/apt/sources.list.d/msprod.list

# Update and install
sudo apt update
sudo apt install -y mssql-tools unixodbc-dev

# Add to PATH
echo 'export PATH="$PATH:/opt/mssql-tools/bin"' >> ~/.bashrc
source ~/.bashrc
```

### Option B: MySQL/MariaDB (Alternative)

If you prefer MySQL instead of SQL Server:

```bash
# Install MySQL
sudo apt install -y mysql-server

# Secure installation
sudo mysql_secure_installation

# Create database and user
sudo mysql -u root -p << EOF
CREATE DATABASE blockdigit_wallet CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'blockdigit'@'localhost' IDENTIFIED BY 'YourStrongPassword';
GRANT ALL PRIVILEGES ON blockdigit_wallet.* TO 'blockdigit'@'localhost';
FLUSH PRIVILEGES;
EXIT;
EOF
```

**Note**: If using MySQL, you'll need to update `backend/config/database.js` to use `mysql2` dialect.

---

## Step 4: Install PM2 (Process Manager)

```bash
# Install PM2 globally
sudo npm install -g pm2

# Setup PM2 to start on boot
pm2 startup systemd

# Follow the command it outputs (usually something like):
# sudo env PATH=$PATH:/usr/bin pm2 startup systemd -u blockdigit --hp /home/blockdigit
```

---

## Step 5: Install Nginx (Reverse Proxy)

```bash
# Install Nginx
sudo apt install -y nginx

# Start and enable Nginx
sudo systemctl start nginx
sudo systemctl enable nginx

# Check status
sudo systemctl status nginx

# Configure firewall
sudo ufw allow 'Nginx Full'
sudo ufw allow OpenSSH
sudo ufw enable
```

---

## Step 6: Clone and Setup Project

### Clone Repository
```bash
# Navigate to home directory
cd ~

# Clone your repository (replace with your repo URL)
git clone <your-repository-url> Crypto-Wallet
cd Crypto-Wallet

# OR if you're uploading files manually:
# Upload your project files to /home/blockdigit/Crypto-Wallet
```

### Install Backend Dependencies
```bash
cd backend
npm install --production
```

### Install Frontend Dependencies
```bash
cd ../frontend
npm install --production
```

---

## Step 7: Configure Environment Variables

### Backend Environment (.env)
```bash
cd ~/Crypto-Wallet/backend
nano .env
```

**Add/Update these values:**
```env
# Server
NODE_ENV=production
PORT=5000
API_VERSION=v1

# Database (SQL Server)
DB_HOST=localhost
DB_PORT=1433
DB_INSTANCE=SQLEXPRESS
DB_NAME=blockdigit_wallet
DB_USERNAME=sa
DB_PASSWORD=BlockDigit121

# JWT Secrets (Generate strong random strings)
JWT_SECRET=your_super_secret_jwt_key_minimum_32_characters_long
JWT_REFRESH_SECRET=your_refresh_token_secret_key_minimum_32_characters_long
JWT_EXPIRATION=24h
JWT_REFRESH_EXPIRATION=7d

# Encryption
ENCRYPTION_KEY=your_32_character_encryption_key_here

# Frontend URL
FRONTEND_URL=https://yourdomain.com
BACKEND_URL=https://api.yourdomain.com

# Blockchain APIs (Get from providers)
ALCHEMY_API_KEY=your_alchemy_api_key
INFURA_PROJECT_ID=your_infura_project_id

# Payments
NOWPAYMENTS_API_KEY=your_nowpayments_api_key

# Email (Optional - for email verification)
SMTP_HOST=smtp.sendgrid.net
SMTP_PORT=587
SMTP_USER=apikey
SMTP_PASS=your_sendgrid_api_key
```

**Generate secure secrets:**
```bash
# Generate JWT secrets
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

# Generate encryption key
node -e "console.log(require('crypto').randomBytes(16).toString('hex'))"
```

### Frontend Environment (.env.local)
```bash
cd ~/Crypto-Wallet/frontend
nano .env.local
```

**Add:**
```env
NEXT_PUBLIC_API_URL=https://api.yourdomain.com/api/v1
NEXT_PUBLIC_APP_URL=https://yourdomain.com
NEXT_PUBLIC_ALCHEMY_API_KEY=your_alchemy_key
NEXT_PUBLIC_INFURA_PROJECT_ID=your_infura_id
```

---

## Step 8: Setup Database

### Test Database Connection
```bash
cd ~/Crypto-Wallet/backend
npm run db:test
```

### Create Database Tables
```bash
npm run db:sync
```

### Seed Database
```bash
# Seed everything (admin + packages)
npm run db:seed:all

# OR seed individually
npm run db:seed:admin
npm run db:seed:mining
```

---

## Step 9: Build Frontend

```bash
cd ~/Crypto-Wallet/frontend

# Build for production
npm run build

# Test production build
npm start
# (Press Ctrl+C after testing)
```

---

## Step 10: Configure PM2

### Create PM2 Ecosystem File
```bash
cd ~/Crypto-Wallet
nano ecosystem.config.js
```

**Add:**
```javascript
module.exports = {
  apps: [
    {
      name: 'blockdigit-backend',
      script: './backend/src/server.js',
      cwd: './backend',
      instances: 1,
      exec_mode: 'fork',
      env: {
        NODE_ENV: 'production',
        PORT: 5000
      },
      error_file: './logs/backend-error.log',
      out_file: './logs/backend-out.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      merge_logs: true,
      autorestart: true,
      max_memory_restart: '1G'
    },
    {
      name: 'blockdigit-frontend',
      script: 'npm',
      args: 'start',
      cwd: './frontend',
      instances: 1,
      exec_mode: 'fork',
      env: {
        NODE_ENV: 'production',
        PORT: 3000
      },
      error_file: './logs/frontend-error.log',
      out_file: './logs/frontend-out.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      merge_logs: true,
      autorestart: true,
      max_memory_restart: '1G'
    }
  ]
};
```

### Create Logs Directory
```bash
mkdir -p ~/Crypto-Wallet/logs
```

### Start Applications with PM2
```bash
cd ~/Crypto-Wallet
pm2 start ecosystem.config.js

# Save PM2 configuration
pm2 save

# Check status
pm2 status
pm2 logs
```

---

## Step 11: Configure Nginx

### Create Nginx Configuration
```bash
sudo nano /etc/nginx/sites-available/blockdigit
```

**Add:**
```nginx
# Backend API
server {
    listen 80;
    server_name api.yourdomain.com;

    location / {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}

# Frontend
server {
    listen 80;
    server_name yourdomain.com www.yourdomain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

**If using single domain:**
```nginx
server {
    listen 80;
    server_name yourdomain.com www.yourdomain.com;

    # Frontend
    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    # Backend API
    location /api {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

### Enable Site
```bash
# Create symlink
sudo ln -s /etc/nginx/sites-available/blockdigit /etc/nginx/sites-enabled/

# Remove default site (optional)
sudo rm /etc/nginx/sites-enabled/default

# Test Nginx configuration
sudo nginx -t

# Reload Nginx
sudo systemctl reload nginx
```

---

## Step 12: Setup SSL with Let's Encrypt

### Install Certbot
```bash
sudo apt install -y certbot python3-certbot-nginx
```

### Get SSL Certificate
```bash
# For single domain
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com

# For separate API domain
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com -d api.yourdomain.com
```

### Auto-Renewal
```bash
# Test renewal
sudo certbot renew --dry-run

# Certbot automatically sets up renewal, but verify:
sudo systemctl status certbot.timer
```

---

## Step 13: Configure Firewall

```bash
# Allow SSH (IMPORTANT - do this first!)
sudo ufw allow OpenSSH

# Allow HTTP and HTTPS
sudo ufw allow 'Nginx Full'

# Allow SQL Server (if needed from external)
# sudo ufw allow 1433/tcp

# Enable firewall
sudo ufw enable

# Check status
sudo ufw status
```

---

## Step 14: Setup File Permissions

```bash
cd ~/Crypto-Wallet

# Set ownership
sudo chown -R blockdigit:blockdigit .

# Set permissions for uploads
chmod -R 755 backend/uploads
chmod -R 755 frontend/public
```

---

## Step 15: Setup Automatic Backups (Optional but Recommended)

### Create Backup Script
```bash
mkdir -p ~/backups
nano ~/backups/backup-database.sh
```

**Add:**
```bash
#!/bin/bash
BACKUP_DIR="/home/blockdigit/backups"
DATE=$(date +%Y%m%d_%H%M%S)
DB_NAME="blockdigit_wallet"
DB_USER="sa"
DB_PASS="YourSQLServerPassword"

# Create backup
/opt/mssql-tools/bin/sqlcmd -S localhost -U $DB_USER -P $DB_PASS -Q "BACKUP DATABASE [$DB_NAME] TO DISK = '$BACKUP_DIR/backup_$DATE.bak'"

# Keep only last 7 days of backups
find $BACKUP_DIR -name "backup_*.bak" -mtime +7 -delete

echo "Backup completed: backup_$DATE.bak"
```

### Make Executable
```bash
chmod +x ~/backups/backup-database.sh
```

### Setup Cron Job
```bash
crontab -e
```

**Add (daily backup at 2 AM):**
```
0 2 * * * /home/blockdigit/backups/backup-database.sh >> /home/blockdigit/backups/backup.log 2>&1
```

---

## Step 16: Verify Installation

### Check Services
```bash
# Check PM2
pm2 status
pm2 logs

# Check Nginx
sudo systemctl status nginx

# Check SQL Server
sudo systemctl status mssql-server

# Check ports
sudo netstat -tlnp | grep -E ':(3000|5000|1433|80|443)'
```

### Test Endpoints
```bash
# Test backend health
curl http://localhost:5000/health

# Test frontend
curl http://localhost:3000
```

---

## Step 17: Monitoring and Maintenance

### PM2 Commands
```bash
# View logs
pm2 logs

# View specific app logs
pm2 logs blockdigit-backend
pm2 logs blockdigit-frontend

# Restart apps
pm2 restart all
pm2 restart blockdigit-backend

# Stop apps
pm2 stop all

# Delete apps
pm2 delete all

# Monitor
pm2 monit
```

### View Logs
```bash
# Application logs
tail -f ~/Crypto-Wallet/logs/backend-error.log
tail -f ~/Crypto-Wallet/logs/frontend-error.log

# Nginx logs
sudo tail -f /var/log/nginx/access.log
sudo tail -f /var/log/nginx/error.log

# SQL Server logs
sudo tail -f /var/opt/mssql/log/errorlog
```

---

## Quick Reference Commands

### Start Everything
```bash
pm2 start ecosystem.config.js
pm2 save
```

### Stop Everything
```bash
pm2 stop all
```

### Restart Everything
```bash
pm2 restart all
```

### Update Application
```bash
cd ~/Crypto-Wallet
git pull
cd backend && npm install --production
cd ../frontend && npm install --production && npm run build
pm2 restart all
```

### View Status
```bash
pm2 status
sudo systemctl status nginx
sudo systemctl status mssql-server
```

---

## Troubleshooting

### Backend Not Starting
```bash
# Check logs
pm2 logs blockdigit-backend

# Check database connection
cd ~/Crypto-Wallet/backend
npm run db:test

# Check environment variables
cat .env
```

### Frontend Not Starting
```bash
# Check logs
pm2 logs blockdigit-frontend

# Rebuild
cd ~/Crypto-Wallet/frontend
npm run build
pm2 restart blockdigit-frontend
```

### Database Connection Issues
```bash
# Check SQL Server status
sudo systemctl status mssql-server

# Test connection
/opt/mssql-tools/bin/sqlcmd -S localhost -U sa -P YourPassword -Q "SELECT @@VERSION"

# Check firewall
sudo ufw status
```

### Nginx Issues
```bash
# Test configuration
sudo nginx -t

# Check error logs
sudo tail -f /var/log/nginx/error.log

# Reload Nginx
sudo systemctl reload nginx
```

---

## Security Checklist

- [ ] Firewall configured (UFW)
- [ ] SSH key authentication (disable password auth)
- [ ] Strong passwords for all services
- [ ] SSL certificates installed
- [ ] Regular backups configured
- [ ] PM2 auto-restart enabled
- [ ] Log rotation configured
- [ ] Environment variables secured
- [ ] SQL Server not exposed to public
- [ ] Regular system updates scheduled

---

## Performance Optimization

### Enable Gzip Compression in Nginx
Add to Nginx config:
```nginx
gzip on;
gzip_vary on;
gzip_min_length 1024;
gzip_types text/plain text/css text/xml text/javascript application/x-javascript application/xml+rss application/json;
```

### Optimize Node.js
```bash
# Increase Node.js memory limit
export NODE_OPTIONS="--max-old-space-size=2048"
```

---

## Complete Setup Script

Save this as `setup-vps.sh` and run: `bash setup-vps.sh`

```bash
#!/bin/bash
set -e

echo "🚀 Starting VPS Setup..."

# Update system
sudo apt update && sudo apt upgrade -y

# Install Node.js
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# Install PM2
sudo npm install -g pm2

# Install Nginx
sudo apt install -y nginx

# Install SQL Server
curl https://packages.microsoft.com/keys/microsoft.asc | sudo apt-key add -
curl https://packages.microsoft.com/config/ubuntu/20.04/mssql-server-2022.list | sudo tee /etc/apt/sources.list.d/mssql-server.list
sudo apt update
sudo apt install -y mssql-server

echo "✅ Basic setup complete!"
echo "📝 Next steps:"
echo "   1. Run: sudo /opt/mssql/bin/mssql-conf setup"
echo "   2. Configure .env files"
echo "   3. Run: npm run db:setup"
echo "   4. Configure Nginx"
echo "   5. Setup SSL with Certbot"
```

---

**Last Updated**: December 2024
**Status**: ✅ Production Ready

