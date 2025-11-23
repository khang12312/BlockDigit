#!/bin/bash
# Complete VPS Setup Script with SQL Server Password
# Run: bash VPS_SETUP_WITH_PASSWORD.sh

set -e

echo "╔════════════════════════════════════════════════════════╗"
echo "║   🚀 Block Digit Wallet - Complete VPS Setup          ║"
echo "╚════════════════════════════════════════════════════════╝"
echo ""

# SQL Server Configuration
SQL_PASSWORD="BlockDigit121"
DB_NAME="blockdigit_wallet"

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

echo -e "${YELLOW}Step 1: Updating system...${NC}"
sudo apt update && sudo apt upgrade -y

echo -e "${YELLOW}Step 2: Installing essential tools...${NC}"
sudo apt install -y curl wget git build-essential software-properties-common

echo -e "${YELLOW}Step 3: Installing Node.js 18...${NC}"
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs
echo -e "${GREEN}✅ Node.js $(node --version) installed${NC}"

echo -e "${YELLOW}Step 4: Installing PM2...${NC}"
sudo npm install -g pm2

echo -e "${YELLOW}Step 5: Installing Nginx...${NC}"
sudo apt install -y nginx
sudo systemctl enable nginx
sudo systemctl start nginx

echo -e "${YELLOW}Step 6: Installing SQL Server...${NC}"
curl https://packages.microsoft.com/keys/microsoft.asc | sudo apt-key add -
curl https://packages.microsoft.com/config/ubuntu/20.04/mssql-server-2022.list | sudo tee /etc/apt/sources.list.d/mssql-server.list
sudo apt update
sudo apt install -y mssql-server

echo -e "${YELLOW}Step 7: Configuring SQL Server...${NC}"
echo -e "${YELLOW}Setting SA password to: ${SQL_PASSWORD}${NC}"
sudo /opt/mssql/bin/mssql-conf setup << EOF
2
yes
${SQL_PASSWORD}
${SQL_PASSWORD}
EOF

sudo systemctl enable mssql-server
sudo systemctl start mssql-server
sleep 5

echo -e "${YELLOW}Step 8: Installing SQL Server tools...${NC}"
curl https://packages.microsoft.com/config/ubuntu/20.04/prod.list | sudo tee /etc/apt/sources.list.d/msprod.list
sudo apt update
sudo apt install -y mssql-tools unixodbc-dev

if ! grep -q "/opt/mssql-tools/bin" ~/.bashrc; then
    echo 'export PATH="$PATH:/opt/mssql-tools/bin"' >> ~/.bashrc
fi
export PATH="$PATH:/opt/mssql-tools/bin"

echo -e "${YELLOW}Step 9: Testing SQL Server connection...${NC}"
sleep 3
/opt/mssql-tools/bin/sqlcmd -S localhost -U sa -P "${SQL_PASSWORD}" -Q "SELECT @@VERSION" || {
    echo -e "${RED}❌ SQL Server connection failed. Please check configuration.${NC}"
    exit 1
}
echo -e "${GREEN}✅ SQL Server connection successful${NC}"

echo -e "${YELLOW}Step 10: Creating database...${NC}"
/opt/mssql-tools/bin/sqlcmd -S localhost -U sa -P "${SQL_PASSWORD}" -Q "IF NOT EXISTS (SELECT * FROM sys.databases WHERE name = '${DB_NAME}') CREATE DATABASE [${DB_NAME}]" || {
    echo -e "${YELLOW}⚠️  Database might already exist, continuing...${NC}"
}
echo -e "${GREEN}✅ Database ready${NC}"

echo -e "${YELLOW}Step 11: Configuring firewall...${NC}"
sudo ufw allow OpenSSH
sudo ufw allow 'Nginx Full'
sudo ufw --force enable

echo ""
echo "╔════════════════════════════════════════════════════════╗"
echo "║   ✅ SYSTEM SETUP COMPLETE!                            ║"
echo "╚════════════════════════════════════════════════════════╝"
echo ""
echo -e "${GREEN}SQL Server Credentials:${NC}"
echo "   Username: sa"
echo "   Password: ${SQL_PASSWORD}"
echo "   Database: ${DB_NAME}"
echo ""
echo -e "${GREEN}Next Steps:${NC}"
echo ""
echo "1. Clone/Upload your project:"
echo "   ${YELLOW}cd ~ && git clone <your-repo> Crypto-Wallet${NC}"
echo ""
echo "2. Create .env file in backend:"
echo "   ${YELLOW}cd Crypto-Wallet/backend${NC}"
echo "   ${YELLOW}cp env.example .env${NC}"
echo "   ${YELLOW}nano .env${NC}"
echo "   (Password is already set: ${SQL_PASSWORD})"
echo ""
echo "3. Install dependencies:"
echo "   ${YELLOW}npm install --production${NC}"
echo "   ${YELLOW}cd ../frontend && npm install --production${NC}"
echo ""
echo "4. Setup database:"
echo "   ${YELLOW}cd ../backend && npm run db:setup${NC}"
echo ""
echo "5. Build frontend:"
echo "   ${YELLOW}cd ../frontend && npm run build${NC}"
echo ""
echo "6. Start with PM2:"
echo "   ${YELLOW}cd .. && pm2 start ecosystem.config.js${NC}"
echo "   ${YELLOW}pm2 startup && pm2 save${NC}"
echo ""
echo -e "${GREEN}For detailed instructions, see: VPS_UBUNTU_SETUP.md${NC}"
echo ""

