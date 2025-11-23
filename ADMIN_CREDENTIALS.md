# Admin Panel Login Credentials

## Default Admin Credentials

After running the seed script, use these credentials to login:

```
Email:    admin@blockdigit.com
Password: Admin123!
Username: admin
Role:     super_admin
```

## Login URL

```
http://localhost:3000/admin/login
```

## How to Seed Admin User

### Option 1: Using npm script
```bash
cd backend
npm run db:seed:admin
```

### Option 2: Direct node command
```bash
cd backend
node src/scripts/seedAdmin.js
```

## Important Notes

⚠️ **SECURITY WARNING**: Change the default password after first login!

The seed script will:
- Create a new admin user if one doesn't exist
- Update the password and role if the admin user already exists
- Ensure the user has `super_admin` role and is active

## Supported Admin Roles

The following roles have access to the admin panel:
- `super_admin` - Full access (used by seed script)
- `payout_admin` - Payout management
- `report_admin` - Reports and analytics
- `notification_admin` - Notifications
- `admin` - General admin access
