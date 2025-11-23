# ⚡ Quick VPS Setup - Ubuntu

## One-Command Setup

```bash
bash VPS_SETUP_WITH_PASSWORD.sh
```

This script will:
- ✅ Install Node.js 18
- ✅ Install PM2
- ✅ Install Nginx
- ✅ Install SQL Server
- ✅ Configure SQL Server with password: **BlockDigit121**
- ✅ Create database: **blockdigit_wallet**
- ✅ Configure firewall

---

## After Running Setup Script

### 1. Clone/Upload Project
```bash
cd ~
git clone <your-repo-url> Crypto-Wallet
cd Crypto-Wallet
```

### 2. Configure Environment

**Backend .env:**
```bash
cd backend
cp env.example .env
nano .env
```

**The .env file should have:**
```env
DB_HOST=localhost
DB_PORT=1433
DB_INSTANCE=SQLEXPRESS
DB_NAME=blockdigit_wallet
DB_USERNAME=sa
DB_PASSWORD=BlockDigit121
```

### 3. Install Dependencies
```bash
# Backend
cd backend
npm install --production

# Frontend
cd ../frontend
npm install --production
```

### 4. Setup Database
```bash
cd ~/Crypto-Wallet/backend
npm run db:setup
```

### 5. Build Frontend
```bash
cd ~/Crypto-Wallet/frontend
npm run build
```

### 6. Start Applications
```bash
cd ~/Crypto-Wallet
pm2 start ecosystem.config.js
pm2 startup
pm2 save
```

### 7. Configure Nginx
```bash
sudo nano /etc/nginx/sites-available/blockdigit
```

**Add configuration (see VPS_UBUNTU_SETUP.md for full config):**
```nginx
server {
    listen 80;
    server_name yourdomain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    location /api {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
}
```

```bash
sudo ln -s /etc/nginx/sites-available/blockdigit /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

### 8. Setup SSL
```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com
```

---

## SQL Server Credentials

```
Username: sa
Password: BlockDigit121
Database: blockdigit_wallet
Host: localhost
Port: 1433
```

---

## Quick Commands

```bash
# Check status
pm2 status
sudo systemctl status nginx
sudo systemctl status mssql-server

# View logs
pm2 logs

# Restart
pm2 restart all

# Test database
cd ~/Crypto-Wallet/backend
npm run db:test
```

---

## Troubleshooting

### SQL Server Not Starting
```bash
sudo systemctl status mssql-server
sudo journalctl -u mssql-server -n 50
```

### Connection Failed
```bash
# Test connection
/opt/mssql-tools/bin/sqlcmd -S localhost -U sa -P BlockDigit121 -Q "SELECT @@VERSION"
```

### PM2 Not Starting
```bash
pm2 logs
cd ~/Crypto-Wallet/backend && node src/server.js  # Test directly
```

---

**For complete setup guide, see: `VPS_UBUNTU_SETUP.md`**

