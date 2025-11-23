# 📝 VPS Ubuntu - Quick Commands Reference

## 🚀 Initial Setup

### Run Quick Setup Script
```bash
bash VPS_QUICK_SETUP.sh
```

### Manual Setup (Step by Step)

#### 1. System Update
```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y curl wget git build-essential
```

#### 2. Install Node.js 18
```bash
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs
node --version  # Verify
```

#### 3. Install PM2
```bash
sudo npm install -g pm2
pm2 startup systemd
# Follow the command it outputs
```

#### 4. Install Nginx
```bash
sudo apt install -y nginx
sudo systemctl enable nginx
sudo systemctl start nginx
```

#### 5. Install SQL Server
```bash
# Add Microsoft repository
curl https://packages.microsoft.com/keys/microsoft.asc | sudo apt-key add -
curl https://packages.microsoft.com/config/ubuntu/20.04/mssql-server-2022.list | sudo tee /etc/apt/sources.list.d/mssql-server.list

# Install
sudo apt update
sudo apt install -y mssql-server

# Configure (interactive)
sudo /opt/mssql/bin/mssql-conf setup
# Choose: 2 (Express), Accept license, Set SA password

# Start and enable
sudo systemctl enable mssql-server
sudo systemctl start mssql-server
```

#### 6. Install SQL Tools
```bash
curl https://packages.microsoft.com/config/ubuntu/20.04/prod.list | sudo tee /etc/apt/sources.list.d/msprod.list
sudo apt update
sudo apt install -y mssql-tools unixodbc-dev
echo 'export PATH="$PATH:/opt/mssql-tools/bin"' >> ~/.bashrc
source ~/.bashrc
```

---

## 📦 Project Setup

### Clone/Upload Project
```bash
cd ~
git clone <your-repo-url> Crypto-Wallet
cd Crypto-Wallet
```

### Install Dependencies
```bash
# Backend
cd backend
npm install --production

# Frontend
cd ../frontend
npm install --production
```

### Configure Environment
```bash
# Backend .env
cd ~/Crypto-Wallet/backend
nano .env
# (Add your configuration - see VPS_UBUNTU_SETUP.md)

# Frontend .env.local
cd ../frontend
nano .env.local
# (Add your configuration)
```

### Setup Database
```bash
cd ~/Crypto-Wallet/backend

# Test connection
npm run db:test

# Create tables
npm run db:sync

# Seed data
npm run db:seed:all
```

### Build Frontend
```bash
cd ~/Crypto-Wallet/frontend
npm run build
```

---

## 🔧 PM2 Management

### Start Applications
```bash
cd ~/Crypto-Wallet
pm2 start ecosystem.config.js
pm2 save
```

### PM2 Commands
```bash
# Status
pm2 status

# Logs
pm2 logs
pm2 logs blockdigit-backend
pm2 logs blockdigit-frontend

# Restart
pm2 restart all
pm2 restart blockdigit-backend

# Stop
pm2 stop all

# Delete
pm2 delete all

# Monitor
pm2 monit

# Save configuration
pm2 save
```

---

## 🌐 Nginx Configuration

### Create Config File
```bash
sudo nano /etc/nginx/sites-available/blockdigit
```

### Enable Site
```bash
sudo ln -s /etc/nginx/sites-available/blockdigit /etc/nginx/sites-enabled/
sudo rm /etc/nginx/sites-enabled/default  # Remove default
sudo nginx -t  # Test
sudo systemctl reload nginx
```

### Nginx Commands
```bash
# Test configuration
sudo nginx -t

# Reload
sudo systemctl reload nginx

# Restart
sudo systemctl restart nginx

# Status
sudo systemctl status nginx

# Logs
sudo tail -f /var/log/nginx/error.log
sudo tail -f /var/log/nginx/access.log
```

---

## 🔒 SSL Setup

### Install Certbot
```bash
sudo apt install -y certbot python3-certbot-nginx
```

### Get Certificate
```bash
# Single domain
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com

# With API subdomain
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com -d api.yourdomain.com
```

### Auto-Renewal
```bash
# Test
sudo certbot renew --dry-run

# Check status
sudo systemctl status certbot.timer
```

---

## 🗄️ Database Management

### SQL Server Commands
```bash
# Status
sudo systemctl status mssql-server

# Start/Stop/Restart
sudo systemctl start mssql-server
sudo systemctl stop mssql-server
sudo systemctl restart mssql-server

# Connect via command line
/opt/mssql-tools/bin/sqlcmd -S localhost -U sa -P BlockDigit121 -Q "SELECT @@VERSION"

# Backup database
/opt/mssql-tools/bin/sqlcmd -S localhost -U sa -P BlockDigit121 -Q "BACKUP DATABASE [blockdigit_wallet] TO DISK = '/home/blockdigit/backup.bak'"
```

### Database Scripts
```bash
cd ~/Crypto-Wallet/backend

# Test connection
npm run db:test

# Sync tables
npm run db:sync

# Seed admin
npm run db:seed:admin

# Seed packages
npm run db:seed:mining

# Seed everything
npm run db:seed:all
```

---

## 🔥 Firewall (UFW)

```bash
# Allow SSH (IMPORTANT!)
sudo ufw allow OpenSSH

# Allow HTTP/HTTPS
sudo ufw allow 'Nginx Full'

# Allow SQL Server (if needed)
sudo ufw allow 1433/tcp

# Enable
sudo ufw enable

# Status
sudo ufw status

# Disable (if needed)
sudo ufw disable
```

---

## 📊 Monitoring

### Check Services
```bash
# PM2
pm2 status
pm2 logs

# Nginx
sudo systemctl status nginx

# SQL Server
sudo systemctl status mssql-server

# Check ports
sudo netstat -tlnp | grep -E ':(3000|5000|1433|80|443)'
```

### View Logs
```bash
# Application logs
tail -f ~/Crypto-Wallet/logs/backend-error.log
tail -f ~/Crypto-Wallet/logs/frontend-error.log

# PM2 logs
pm2 logs

# Nginx logs
sudo tail -f /var/log/nginx/error.log
sudo tail -f /var/log/nginx/access.log

# SQL Server logs
sudo tail -f /var/opt/mssql/log/errorlog
```

---

## 🔄 Update Application

```bash
cd ~/Crypto-Wallet

# Pull latest code
git pull

# Update backend
cd backend
npm install --production

# Update frontend
cd ../frontend
npm install --production
npm run build

# Restart
pm2 restart all
```

---

## 🗑️ Cleanup

### Remove Old Logs
```bash
# PM2 logs
pm2 flush

# Application logs
rm ~/Crypto-Wallet/logs/*.log

# Nginx logs (rotate)
sudo logrotate -f /etc/logrotate.d/nginx
```

### Remove Old Backups
```bash
find ~/backups -name "*.bak" -mtime +7 -delete
```

---

## 🆘 Emergency Commands

### Restart Everything
```bash
pm2 restart all
sudo systemctl restart nginx
sudo systemctl restart mssql-server
```

### Stop Everything
```bash
pm2 stop all
sudo systemctl stop nginx
```

### Check What's Running
```bash
pm2 list
sudo systemctl list-units --type=service --state=running
```

### Free Up Space
```bash
# Clean apt cache
sudo apt clean

# Remove old kernels
sudo apt autoremove

# Check disk usage
df -h
du -sh ~/Crypto-Wallet/*
```

---

## 📋 Complete Setup Checklist

- [ ] System updated
- [ ] Node.js 18+ installed
- [ ] PM2 installed and configured
- [ ] Nginx installed and running
- [ ] SQL Server installed and configured
- [ ] Project cloned/uploaded
- [ ] Dependencies installed
- [ ] Environment variables configured
- [ ] Database created and seeded
- [ ] Frontend built
- [ ] PM2 apps started
- [ ] Nginx configured
- [ ] SSL certificates installed
- [ ] Firewall configured
- [ ] Backups configured
- [ ] Monitoring setup

---

## 🎯 Quick Start (After Initial Setup)

```bash
# 1. Navigate to project
cd ~/Crypto-Wallet

# 2. Start everything
pm2 start ecosystem.config.js
pm2 save

# 3. Check status
pm2 status

# 4. View logs
pm2 logs
```

---

**For detailed setup instructions, see: `VPS_UBUNTU_SETUP.md`**

