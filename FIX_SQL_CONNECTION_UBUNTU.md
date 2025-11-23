# Fix SQL Server Connection on Ubuntu

## Step 1: Check SQL Server Status

```bash
sudo systemctl status mssql-server
```

## Step 2: Check if SQL Server is Running

```bash
sudo systemctl is-active mssql-server
```

If not running, start it:
```bash
sudo systemctl start mssql-server
sudo systemctl enable mssql-server
```

## Step 3: Check SQL Server Port

```bash
sudo netstat -tlnp | grep 1433
```

## Step 4: Test Connection with sqlcmd

```bash
/opt/mssql-tools/bin/sqlcmd -S localhost -U sa -P BlockDigit121 -Q "SELECT @@VERSION"
```

## Step 5: Check SQL Server Configuration

```bash
sudo /opt/mssql/bin/mssql-conf list
```

## Step 6: Check SQL Server Logs

```bash
sudo tail -f /var/opt/mssql/log/errorlog
```

## Step 7: Fix Connection String

If using named instance, try without instance name:

Update `.env`:
```env
DB_HOST=localhost
DB_PORT=1433
DB_NAME=blockdigit_wallet
DB_USERNAME=sa
DB_PASSWORD=BlockDigit121
```

Remove `DB_INSTANCE` or set it to empty.

## Step 8: Restart SQL Server

```bash
sudo systemctl restart mssql-server
```

## Step 9: Test Again

```bash
cd /var/www/Crypto-Wallet/backend
npm run db:test
```

