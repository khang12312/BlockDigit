# 🔐 SQL Server Credentials

## Production Credentials

**⚠️ KEEP THIS FILE SECURE - DO NOT COMMIT TO GIT**

### SQL Server Authentication

```
Username: sa
Password: BlockDigit121
Database: blockdigit_wallet
Host: localhost
Port: 1433
Instance: SQLEXPRESS (or default)
```

### Connection String

```
Server=localhost;Database=blockdigit_wallet;User Id=sa;Password=BlockDigit121;
```

### For Named Instance (SQLEXPRESS)

```
Server=localhost\SQLEXPRESS;Database=blockdigit_wallet;User Id=sa;Password=BlockDigit121;
```

---

## Environment Variables

### Backend .env
```env
DB_HOST=localhost
DB_PORT=1433
DB_INSTANCE=SQLEXPRESS
DB_NAME=blockdigit_wallet
DB_USERNAME=sa
DB_PASSWORD=BlockDigit121
```

---

## Quick Test Connection

```bash
# Using sqlcmd
/opt/mssql-tools/bin/sqlcmd -S localhost -U sa -P BlockDigit121 -Q "SELECT @@VERSION"

# Using Node.js script
cd backend
npm run db:test
```

---

## Security Notes

1. **Change password in production** - Use a stronger password
2. **Don't commit .env files** - Add to .gitignore
3. **Use environment variables** - Never hardcode in code
4. **Restrict access** - Only allow localhost connections
5. **Regular backups** - Setup automated backups

---

## Change Password (Recommended)

```sql
-- Connect to SQL Server
/opt/mssql-tools/bin/sqlcmd -S localhost -U sa -P BlockDigit121

-- Change password
ALTER LOGIN sa WITH PASSWORD = 'NewStrongPassword123!';
GO
```

Then update `.env` file with new password.

---

**Last Updated**: December 2024
**Status**: ⚠️ Change password before production deployment

