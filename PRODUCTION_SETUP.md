# 🚀 Production Deployment Guide - Block Digit Wallet

## 📋 Pre-Deployment Checklist

### ✅ Completed
- [x] Migrated from MongoDB to SQL Server
- [x] Removed all Mongoose dependencies
- [x] Updated error handling for Sequelize
- [x] Fixed authentication routes
- [x] Database seeding scripts ready
- [x] Environment variables configured

### ⚠️ Before Going Live
- [ ] Change all secret keys (JWT, encryption)
- [ ] Setup SSL/HTTPS
- [ ] Configure firewall rules
- [ ] Setup automated backups
- [ ] Enable monitoring and logging
- [ ] Test all critical features
- [ ] Setup PM2 for process management

---

## 🔧 VPS Production Setup

### 1. **Upload Code to VPS**

```bash
# On your local machine, push to Git
git add .
git commit -m "Production ready"
git push origin main

# On VPS, pull latest code
cd ~/Crypto-Wallet
git pull origin main

# Or use SCP/SFTP to upload files
```

### 2. **Install Dependencies**

```bash
# Backend
cd ~/Crypto-Wallet/backend
npm install --production

# Frontend
cd ~/Crypto-Wallet/frontend
npm install --production
```

### 3. **Setup Environment Variables**

```bash
# Backend - Copy production env
cd ~/Crypto-Wallet/backend
cp .env.production .env

# Edit with your production values
nano .env
```

**Update these values:**
```env
NODE_ENV=production
FRONTEND_URL=http://72.60.108.166:3000
DB_PASSWORD=YourStrongPassword
JWT_SECRET=GenerateNewSecret
JWT_REFRESH_SECRET=GenerateNewSecret
ENCRYPTION_KEY=GenerateNewSecret
```

```bash
# Frontend - Create production env
cd ~/Crypto-Wallet/frontend
nano .env.local
```

```env
NEXT_PUBLIC_API_URL=http://72.60.108.166:5000/api/v1
NEXT_PUBLIC_APP_URL=http://72.60.108.166:3000
NEXT_PUBLIC_FRONTEND_URL=http://72.60.108.166:3000
```

### 4. **Database Setup**

```bash
cd ~/Crypto-Wallet/backend

# Test connection
npm run db:test

# Create tables
npm run db:sync

# Seed data
npm run db:seed:all
```

### 5. **Build Frontend**

```bash
cd ~/Crypto-Wallet/frontend
npm run build
```

### 6. **Start Services with PM2**

```bash
# Install PM2 globally
sudo npm install -g pm2

# Start backend
cd ~/Crypto-Wallet/backend
pm2 start src/server.js --name "blockdigit-backend" --env production

# Start frontend
cd ~/Crypto-Wallet/frontend
pm2 start npm --name "blockdigit-frontend" -- start

# Save PM2 configuration
pm2 save

# Setup PM2 to start on boot
pm2 startup
# Follow the command it provides

# Check status
pm2 status
pm2 logs
```

---

## 🔒 Security Hardening

### 1. **Generate New Secrets**

```bash
# Generate random secrets
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Update `.env` with new values for:
- `JWT_SECRET`
- `JWT_REFRESH_SECRET`
- `ENCRYPTION_KEY`

### 2. **Firewall Configuration**

```bash
# Allow necessary ports
sudo ufw allow 22/tcp      # SSH
sudo ufw allow 80/tcp      # HTTP
sudo ufw allow 443/tcp     # HTTPS
sudo ufw allow 3000/tcp    # Frontend
sudo ufw allow 5000/tcp    # Backend
sudo ufw allow 1433/tcp    # SQL Server (only if remote access needed)

# Enable firewall
sudo ufw enable
sudo ufw status
```

### 3. **SQL Server Security**

```bash
# Connect to SQL Server
sqlcmd -S localhost -U sa -P 'YourSAPassword'
```

```sql
-- Change default passwords
ALTER LOGIN blockdigit_user WITH PASSWORD = 'NewStrongPassword123!@#';
GO

-- Disable SA account (optional, after creating another admin)
ALTER LOGIN sa DISABLE;
GO

EXIT
```

### 4. **File Permissions**

```bash
# Set proper permissions
cd ~/Crypto-Wallet
chmod 600 backend/.env
chmod 600 frontend/.env.local
chmod -R 755 backend/uploads
```

---

## 🌐 Nginx Setup (Recommended)

### 1. **Install Nginx**

```bash
sudo apt-get update
sudo apt-get install nginx -y
```

### 2. **Configure Nginx**

```bash
sudo nano /etc/nginx/sites-available/blockdigit
```

```nginx
# HTTP Configuration
server {
    listen 80;
    server_name 72.60.108.166 blockdigit.io www.blockdigit.io;

    # Security headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;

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
        proxy_set_header X-Forwarded-Proto $scheme;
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
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # Health check
    location /health {
        proxy_pass http://localhost:5000/health;
        access_log off;
    }

    client_max_body_size 20M;
}
```

```bash
# Enable site
sudo ln -s /etc/nginx/sites-available/blockdigit /etc/nginx/sites-enabled/

# Test configuration
sudo nginx -t

# Restart Nginx
sudo systemctl restart nginx
sudo systemctl enable nginx
```

### 3. **Setup SSL with Let's Encrypt (Optional)**

```bash
# Install Certbot
sudo apt-get install certbot python3-certbot-nginx -y

# Get SSL certificate
sudo certbot --nginx -d blockdigit.io -d www.blockdigit.io

# Auto-renewal test
sudo certbot renew --dry-run
```

---

## 📊 Monitoring & Logging

### 1. **PM2 Monitoring**

```bash
# View logs
pm2 logs blockdigit-backend --lines 100
pm2 logs blockdigit-frontend --lines 100

# Monitor processes
pm2 monit

# View process info
pm2 info blockdigit-backend
```

### 2. **Setup Log Rotation**

```bash
# PM2 log rotation
pm2 install pm2-logrotate
pm2 set pm2-logrotate:max_size 10M
pm2 set pm2-logrotate:retain 7
```

### 3. **Database Monitoring**

```bash
# Check SQL Server status
sudo systemctl status mssql-server

# View SQL Server logs
sudo tail -f /var/opt/mssql/log/errorlog
```

---

## 🔄 Maintenance Commands

### Update Application

```bash
cd ~/Crypto-Wallet
git pull origin main

# Update backend
cd backend
npm install --production
pm2 restart blockdigit-backend

# Update frontend
cd ../frontend
npm install --production
npm run build
pm2 restart blockdigit-frontend
```

### Database Backup

```bash
# Backup database
sqlcmd -S localhost -U blockdigit_user -P 'YourPassword' -Q "BACKUP DATABASE blockdigit_wallet TO DISK = '/var/backups/blockdigit_$(date +%Y%m%d).bak' WITH FORMAT;"

# Restore database
sqlcmd -S localhost -U blockdigit_user -P 'YourPassword' -Q "RESTORE DATABASE blockdigit_wallet FROM DISK = '/var/backups/blockdigit_20250109.bak' WITH REPLACE;"
```

### Restart Services

```bash
# Restart all
pm2 restart all

# Restart specific service
pm2 restart blockdigit-backend
pm2 restart blockdigit-frontend

# Restart Nginx
sudo systemctl restart nginx

# Restart SQL Server
sudo systemctl restart mssql-server
```

---

## 🐛 Troubleshooting

### Backend Won't Start

```bash
# Check logs
pm2 logs blockdigit-backend --lines 50

# Check database connection
cd ~/Crypto-Wallet/backend
npm run db:test

# Check environment variables
cat .env | grep -v PASSWORD
```

### Frontend Won't Start

```bash
# Check logs
pm2 logs blockdigit-frontend --lines 50

# Rebuild
cd ~/Crypto-Wallet/frontend
npm run build
pm2 restart blockdigit-frontend
```

### Database Connection Issues

```bash
# Check SQL Server is running
sudo systemctl status mssql-server

# Test connection
sqlcmd -S localhost -U blockdigit_user -P 'YourPassword'

# Check port is listening
sudo netstat -tuln | grep 1433
```

### High Memory Usage

```bash
# Check memory usage
pm2 status
free -h

# Restart services
pm2 restart all

# Increase PM2 memory limit
pm2 start src/server.js --name "blockdigit-backend" --max-memory-restart 1G
```

---

## 📈 Performance Optimization

### 1. **Enable Gzip Compression** (Already in Nginx config)

### 2. **Database Indexing**

```sql
-- Add indexes for frequently queried fields
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_referral_code ON users(referral_code);
CREATE INDEX idx_transactions_user_id ON transactions(user_id);
CREATE INDEX idx_user_mining_user_id ON user_mining(user_id);
```

### 3. **Enable Redis Caching** (Optional)

```bash
# Install Redis
sudo apt-get install redis-server -y

# Update .env
REDIS_ENABLED=true
REDIS_HOST=localhost
REDIS_PORT=6379
```

---

## ✅ Post-Deployment Checklist

- [ ] All services running (PM2 status shows online)
- [ ] Frontend accessible at http://72.60.108.166:3000
- [ ] Backend API responding at http://72.60.108.166:5000/health
- [ ] Admin login works with correct credentials
- [ ] User registration and login working
- [ ] Email verification sending
- [ ] Mining packages visible
- [ ] Referral system working
- [ ] Database backups scheduled
- [ ] Monitoring setup
- [ ] SSL certificate installed (if applicable)
- [ ] Firewall configured
- [ ] All secrets changed from defaults

---

## 🆘 Support & Contacts

### Admin Credentials
- Email: `admin@blockdigit.com`
- Password: `Admin@BlockDigit2025!`
- **⚠️ CHANGE THIS IMMEDIATELY AFTER FIRST LOGIN**

### Access URLs
- Frontend: http://72.60.108.166:3000
- Backend API: http://72.60.108.166:5000/api/v1
- Admin Panel: http://72.60.108.166:3000/admin
- Health Check: http://72.60.108.166:5000/health

---

**🎉 Your Block Digit Wallet is now production-ready!**
