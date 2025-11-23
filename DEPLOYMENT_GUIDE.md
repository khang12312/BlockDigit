# 🚀 VPS Deployment Guide

## 📋 Prerequisites
- Node.js 18+ installed
- SQL Server installed and running
- Domain name configured
- SSL certificate (Let's Encrypt recommended)

---

## 🔧 Environment Variables Setup

### **Backend (.env)**

Create `/backend/.env` file:

```env
# Server Configuration
NODE_ENV=production
PORT=5000
API_VERSION=v1

# Database Configuration
DB_HOST=localhost
DB_PORT=1433
DB_NAME=blockdigit_wallet
DB_USER=your_db_user
DB_PASSWORD=your_db_password
DB_DIALECT=mssql

# JWT Configuration
JWT_SECRET=your_super_secret_jwt_key_change_this_in_production
JWT_REFRESH_SECRET=your_super_secret_refresh_key_change_this_in_production
JWT_EXPIRE=24h
JWT_REFRESH_EXPIRE=7d

# CORS Configuration
CORS_ORIGIN=https://yourdomain.com
FRONTEND_URL=https://yourdomain.com

# Admin Configuration
ADMIN_EMAIL=admin@yourdomain.com
ADMIN_PASSWORD=ChangeThisPassword123!

# Email Configuration (Optional)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email@gmail.com
SMTP_PASSWORD=your_app_password
SMTP_FROM=noreply@yourdomain.com

# Redis Configuration (Optional)
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=

# File Upload
MAX_FILE_SIZE=5242880
UPLOAD_PATH=./uploads

# Rate Limiting
RATE_LIMIT_WINDOW=15
RATE_LIMIT_MAX_REQUESTS=100
```

### **Frontend (.env.local)**

Create `/frontend/.env.local` file:

```env
# API Configuration
NEXT_PUBLIC_API_URL=https://api.yourdomain.com/api/v1

# App Configuration
NEXT_PUBLIC_APP_NAME=BlockDigit Wallet
NEXT_PUBLIC_APP_URL=https://yourdomain.com

# Feature Flags
NEXT_PUBLIC_ENABLE_MINING=true
NEXT_PUBLIC_ENABLE_STAKING=true
NEXT_PUBLIC_ENABLE_REFERRALS=true
```

---

## 📦 Installation Steps

### **1. Clone Repository**
```bash
cd /var/www
git clone your-repo-url crypto-wallet
cd crypto-wallet
```

### **2. Backend Setup**
```bash
cd backend
npm install --production
cp .env.example .env
# Edit .env with your VPS details
nano .env
```

### **3. Database Setup**
```bash
# Run database migrations (if any)
npm run migrate

# Seed admin user and initial data
node seeds/admin.seed.js
node seeds/database.seed.js
```

### **4. Frontend Setup**
```bash
cd ../frontend
npm install
cp .env.example .env.local
# Edit .env.local with your API URL
nano .env.local

# Build for production
npm run build
```

### **5. Start Services**

**Using PM2 (Recommended):**
```bash
# Install PM2
npm install -g pm2

# Start backend
cd /var/www/crypto-wallet/backend
pm2 start src/server.js --name "crypto-backend"

# Start frontend
cd /var/www/crypto-wallet/frontend
pm2 start npm --name "crypto-frontend" -- start

# Save PM2 configuration
pm2 save
pm2 startup
```

---

## 🌐 Nginx Configuration

Create `/etc/nginx/sites-available/crypto-wallet`:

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
        proxy_cache_bypass $http_upgrade;
    }
}
```

Enable site and restart Nginx:
```bash
sudo ln -s /etc/nginx/sites-available/crypto-wallet /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

---

## 🔒 SSL Certificate (Let's Encrypt)

```bash
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com -d api.yourdomain.com
```

---

## 🔍 Verify Deployment

1. **Backend Health Check:**
   ```bash
   curl https://api.yourdomain.com/health
   ```

2. **Frontend:**
   - Visit: https://yourdomain.com
   - Login: https://yourdomain.com/admin/login

3. **Admin Login:**
   - Email: admin@blockdigit.com
   - Password: Admin@BlockDigit2025!
   - **⚠️ Change password immediately!**

---

## 📊 Monitoring

```bash
# View logs
pm2 logs crypto-backend
pm2 logs crypto-frontend

# Monitor processes
pm2 monit

# Restart services
pm2 restart crypto-backend
pm2 restart crypto-frontend
```

---

## 🔄 Updates

```bash
cd /var/www/crypto-wallet
git pull origin main

# Backend
cd backend
npm install
pm2 restart crypto-backend

# Frontend
cd ../frontend
npm install
npm run build
pm2 restart crypto-frontend
```

---

## 🛡️ Security Checklist

- [ ] Change default admin password
- [ ] Update JWT secrets in .env
- [ ] Configure firewall (UFW)
- [ ] Enable SSL/HTTPS
- [ ] Set up database backups
- [ ] Configure fail2ban
- [ ] Update CORS origins
- [ ] Set strong database passwords
- [ ] Enable rate limiting
- [ ] Review and update admin wallet addresses

---

## 📞 Support

For issues or questions:
- Check logs: `pm2 logs`
- Review error messages
- Verify environment variables
- Check database connection
- Ensure all services are running

---

## 🎯 Post-Deployment Tasks

1. **Update Admin Wallet Addresses** in:
   - `/frontend/src/app/wallet/deposit/page.tsx` (lines 47-52)

2. **Test All Features:**
   - User registration/login
   - Mining package purchase
   - Deposit requests
   - Withdrawal requests
   - Admin approvals
   - Wallet management

3. **Monitor Performance:**
   - Check server resources
   - Monitor API response times
   - Review error logs
   - Test under load

---

**🎉 Deployment Complete!**
