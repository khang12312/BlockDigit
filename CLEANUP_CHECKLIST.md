# 🧹 Code Cleanup & VPS Preparation Checklist

## ✅ Completed

### 1. Environment Variables
- [x] Created centralized API config (`frontend/src/config/api.config.ts`)
- [x] All localhost URLs now use `process.env.NEXT_PUBLIC_API_URL`
- [x] Backend uses environment variables for all configurations
- [x] Created comprehensive environment setup guide

### 2. Seed Files
- [x] Created `backend/seeds/admin.seed.js` - Admin user only
- [x] Created `backend/seeds/database.seed.js` - Complete database setup
  - Admin user
  - Mining packages (5 packages)
  - Conversion rates
  - All necessary initial data

### 3. Documentation
- [x] Created `DEPLOYMENT_GUIDE.md` - Complete VPS deployment instructions
- [x] Created `ENVIRONMENT_SETUP.md` - Environment variables guide
- [x] Includes Nginx configuration
- [x] Includes SSL setup with Let's Encrypt
- [x] Includes PM2 process management

---

## 📋 Manual Steps Required

### Before Deployment

1. **Update Admin Wallet Addresses**
   - File: `frontend/src/app/wallet/deposit/page.tsx` (lines 47-52)
   - Replace placeholder addresses with your actual wallet addresses:
     ```typescript
     const adminWallets = {
       'USDT-TRC20': 'YOUR_ACTUAL_TRC20_ADDRESS',
       'USDT-ERC20': 'YOUR_ACTUAL_ERC20_ADDRESS',
       'BTC': 'YOUR_ACTUAL_BTC_ADDRESS',
       'ETH': 'YOUR_ACTUAL_ETH_ADDRESS'
     };
     ```

2. **Generate Secure Secrets**
   ```bash
   # Generate JWT secrets
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

3. **Update Environment Files**
   - Backend: Copy `backend/.env.example` to `backend/.env`
   - Frontend: Copy `frontend/.env.example` to `frontend/.env.local`
   - Fill in all values with your VPS details

---

## 🚀 Deployment Steps

### 1. Prepare VPS
```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Node.js 18+
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# Install PM2
sudo npm install -g pm2

# Install Nginx
sudo apt install -y nginx

# Install SQL Server (if not already installed)
# Follow Microsoft's official guide for your OS
```

### 2. Clone and Setup
```bash
# Clone repository
cd /var/www
git clone your-repo-url crypto-wallet
cd crypto-wallet

# Backend setup
cd backend
npm install --production
cp .env.example .env
nano .env  # Edit with your values

# Run database seeds
node seeds/database.seed.js

# Frontend setup
cd ../frontend
npm install
cp .env.example .env.local
nano .env.local  # Edit with your values
npm run build
```

### 3. Start Services
```bash
# Start backend
cd /var/www/crypto-wallet/backend
pm2 start src/server.js --name crypto-backend

# Start frontend
cd /var/www/crypto-wallet/frontend
pm2 start npm --name crypto-frontend -- start

# Save PM2 config
pm2 save
pm2 startup
```

### 4. Configure Nginx
```bash
# Copy nginx config from DEPLOYMENT_GUIDE.md
sudo nano /etc/nginx/sites-available/crypto-wallet

# Enable site
sudo ln -s /etc/nginx/sites-available/crypto-wallet /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

### 5. Setup SSL
```bash
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com -d api.yourdomain.com
```

---

## 🔍 Verification

### Health Checks
```bash
# Backend API
curl https://api.yourdomain.com/health

# Frontend
curl https://yourdomain.com

# PM2 Status
pm2 status
pm2 logs
```

### Test Features
1. User Registration/Login
2. Admin Login (admin@blockdigit.com)
3. Mining Package Purchase
4. Deposit Request
5. Withdrawal Request
6. Admin Approvals
7. Wallet Management

---

## 📊 All Environment Variables Used

### Backend
- `NODE_ENV` - production
- `PORT` - 5000
- `DB_HOST` - Database host
- `DB_NAME` - Database name
- `DB_USER` - Database user
- `DB_PASSWORD` - Database password
- `JWT_SECRET` - JWT signing key
- `JWT_REFRESH_SECRET` - Refresh token key
- `CORS_ORIGIN` - Allowed origins
- `FRONTEND_URL` - Frontend URL
- `SMTP_*` - Email configuration

### Frontend
- `NEXT_PUBLIC_API_URL` - Backend API URL
- `NEXT_PUBLIC_APP_NAME` - App name
- `NEXT_PUBLIC_APP_URL` - App URL

---

## 🎯 Post-Deployment

1. **Change Admin Password**
   - Login with default credentials
   - Immediately change password

2. **Update Admin Wallet Addresses**
   - Add your real cryptocurrency wallet addresses

3. **Test All Features**
   - Complete end-to-end testing
   - Verify all admin approvals work

4. **Monitor Logs**
   ```bash
   pm2 logs crypto-backend
   pm2 logs crypto-frontend
   ```

5. **Setup Backups**
   - Database backups
   - Code backups
   - Environment file backups

---

## 🛡️ Security Checklist

- [ ] Changed default admin password
- [ ] Updated all JWT secrets
- [ ] Configured firewall (UFW)
- [ ] Enabled HTTPS/SSL
- [ ] Set up database backups
- [ ] Configured fail2ban
- [ ] Updated CORS origins
- [ ] Strong database passwords
- [ ] Rate limiting enabled
- [ ] Updated admin wallet addresses

---

## 📞 Troubleshooting

### Backend won't start
- Check `.env` file exists and is configured
- Verify database connection
- Check PM2 logs: `pm2 logs crypto-backend`

### Frontend won't build
- Verify `NEXT_PUBLIC_API_URL` is set
- Check for TypeScript errors
- Run `npm run build` manually

### Database connection fails
- Verify SQL Server is running
- Check credentials in `.env`
- Test connection manually

### API returns 500 errors
- Check backend logs
- Verify all environment variables are set
- Check database tables exist

---

## ✅ Ready for Production

Your application is now ready for VPS deployment with:
- ✅ Environment variables configured
- ✅ Seed files created
- ✅ Documentation complete
- ✅ All localhost URLs replaced
- ✅ Deployment guide ready
- ✅ Security checklist provided

**Next Step:** Follow `DEPLOYMENT_GUIDE.md` for VPS setup!
