# 🔐 Quick Login Guide for Testing

## Admin Credentials

```json
{
  "email": "admin@blockdigit.com",
  "password": "Admin@BlockDigit2025!"
}
```

## Test User Credentials

```json
{
  "email": "testuser@example.com",
  "password": "Test123!@#"
}
```

---

## Quick Login Test

### Admin Login
```bash
curl -X POST http://localhost:5000/api/v1/admin/login \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"admin@blockdigit.com\",\"password\":\"Admin@BlockDigit2025!\"}"
```

### User Login
```bash
curl -X POST http://localhost:5000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"testuser@example.com\",\"password\":\"Test123!@#\"}"
```

---

## Frontend URLs

- **Admin Panel**: http://localhost:3000/admin
- **User Dashboard**: http://localhost:3000/dashboard
- **Test Withdrawal**: http://localhost:3000/test-withdrawal

---

## API Endpoints

- **Admin Login**: `POST /api/v1/admin/login`
- **User Login**: `POST /api/v1/auth/login`
- **Health Check**: `GET /api/v1/health`
- **Withdrawal Request**: `POST /api/v1/withdrawals/request`
- **Mining Purchase**: `POST /api/v1/mining/purchase`

---

**Files Created:**
- ✅ `admin-test-credentials.json` - JSON format credentials
- ✅ `TEST-LOGIN.md` - This quick reference guide
