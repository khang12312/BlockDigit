# 🔧 Environment Variables Configuration

## Backend Environment Variables

Create `backend/.env` file:

```env
# ============================================
# SERVER CONFIGURATION
# ============================================
NODE_ENV=production
PORT=5000
API_VERSION=v1

# ============================================
# DATABASE CONFIGURATION
# ============================================
DB_HOST=your_vps_ip_or_localhost
DB_PORT=1433
DB_NAME=blockdigit_wallet
DB_USER=your_database_user
DB_PASSWORD=your_strong_database_password
DB_DIALECT=mssql
DB_ENCRYPT=true
DB_TRUST_SERVER_CERTIFICATE=false

# ============================================
# JWT SECRETS (CHANGE THESE!)
# ============================================
JWT_SECRET=CHANGE_THIS_TO_RANDOM_64_CHAR_STRING_FOR_PRODUCTION
JWT_REFRESH_SECRET=CHANGE_THIS_TO_ANOTHER_RANDOM_64_CHAR_STRING
JWT_EXPIRE=24h
JWT_REFRESH_EXPIRE=7d

# ============================================
# CORS & FRONTEND
# ============================================
CORS_ORIGIN=https://yourdomain.com,https://www.yourdomain.com
FRONTEND_URL=https://yourdomain.com

# ============================================
# ADMIN CONFIGURATION
# ============================================
ADMIN_EMAIL=admin@yourdomain.com
ADMIN_PASSWORD=YourSecureAdminPassword123!

# ============================================
# EMAIL CONFIGURATION (SMTP)
# ============================================
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your_email@gmail.com
SMTP_PASSWORD=your_app_specific_password
SMTP_FROM=noreply@yourdomain.com
SMTP_FROM_NAME=BlockDigit Wallet

# ============================================
# REDIS (Optional - for caching)
# ============================================
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=
REDIS_DB=0

# ============================================
# FILE UPLOAD
# ============================================
MAX_FILE_SIZE=5242880
UPLOAD_PATH=./uploads
ALLOWED_FILE_TYPES=jpg,jpeg,png,pdf

# ============================================
# RATE LIMITING
# ============================================
RATE_LIMIT_WINDOW=15
RATE_LIMIT_MAX_REQUESTS=100

# ============================================
# SECURITY
# ============================================
BCRYPT_ROUNDS=10
SESSION_SECRET=CHANGE_THIS_TO_RANDOM_STRING

# ============================================
# LOGGING
# ============================================
LOG_LEVEL=info
LOG_FILE=./logs/app.log
```

---

## Frontend Environment Variables

Create `frontend/.env.local` file:

```env
# ============================================
# API CONFIGURATION
# ============================================
NEXT_PUBLIC_API_URL=https://api.yourdomain.com/api/v1

# ============================================
# APP CONFIGURATION
# ============================================
NEXT_PUBLIC_APP_NAME=BlockDigit Wallet
NEXT_PUBLIC_APP_URL=https://yourdomain.com
NEXT_PUBLIC_APP_DESCRIPTION=Secure Cryptocurrency Wallet & Mining Platform

# ============================================
# FEATURE FLAGS
# ============================================
NEXT_PUBLIC_ENABLE_MINING=true
NEXT_PUBLIC_ENABLE_STAKING=true
NEXT_PUBLIC_ENABLE_REFERRALS=true
NEXT_PUBLIC_ENABLE_KYC=true

# ============================================
# ANALYTICS (Optional)
# ============================================
NEXT_PUBLIC_GA_ID=
NEXT_PUBLIC_GTM_ID=

# ============================================
# SOCIAL LINKS (Optional)
# ============================================
NEXT_PUBLIC_TWITTER_URL=
NEXT_PUBLIC_TELEGRAM_URL=
NEXT_PUBLIC_DISCORD_URL=
```

---

## Generate Secure Secrets

Use these commands to generate secure random strings:

```bash
# For JWT secrets (64 characters)
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

# For session secrets (32 characters)
node -e "console.log(require('crypto').randomBytes(16).toString('hex'))"
```

---

## Environment-Specific Configurations

### Development
- Use `localhost` for database and API
- Enable detailed logging
- Disable SSL requirements
- Use `.env.development`

### Production (VPS)
- Use actual domain names
- Enable SSL/HTTPS
- Use strong passwords
- Enable rate limiting
- Use `.env.production`

---

## Security Best Practices

1. **Never commit `.env` files to git**
2. **Change all default passwords**
3. **Use strong, unique secrets**
4. **Enable HTTPS in production**
5. **Restrict CORS origins**
6. **Use environment-specific configs**
7. **Rotate secrets periodically**
8. **Backup `.env` files securely**

---

## Verification Checklist

- [ ] All environment variables set
- [ ] Database connection tested
- [ ] JWT secrets changed from defaults
- [ ] CORS origins configured
- [ ] SMTP settings configured (if using email)
- [ ] Frontend API URL points to backend
- [ ] File upload paths exist
- [ ] Logs directory created
- [ ] Redis configured (if using)
- [ ] Admin credentials set

---

## Quick Setup Commands

```bash
# Backend
cd backend
cp .env.example .env
nano .env  # Edit with your values

# Frontend
cd frontend
cp .env.example .env.local
nano .env.local  # Edit with your values

# Test configuration
npm run dev
```
