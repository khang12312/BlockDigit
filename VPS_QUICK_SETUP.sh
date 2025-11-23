#!/bin/bash
# Quick VPS Setup Script for Block Digit Wallet
# Run: bash VPS_QUICK_SETUP.sh

set -e

echo "╔════════════════════════════════════════════════════════╗"
echo "║   🚀 Block Digit Wallet - VPS Setup                   ║"
echo "╚════════════════════════════════════════════════════════╝"
echo ""

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Check if running as root
if [ "$EUID" -eq 0 ]; then 
   echo -e "${RED}Please run as non-root user (use sudo when needed)${NC}"
   exit 1
fi

echo -e "${YELLOW}Step 1: Updating system...${NC}"
sudo apt update && sudo apt upgrade -y

echo -e "${YELLOW}Step 2: Installing essential tools...${NC}"
sudo apt install -y curl wget git build-essential software-properties-common

echo -e "${YELLOW}Step 3: Installing Node.js 18...${NC}"
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

echo -e "${GREEN}✅ Node.js installed: $(node --version)${NC}"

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

echo -e "${GREEN}✅ SQL Server installed${NC}"
echo -e "${YELLOW}⚠️  IMPORTANT: Run SQL Server setup:${NC}"
echo -e "   ${YELLOW}sudo /opt/mssql/bin/mssql-conf setup${NC}"
echo ""

echo -e "${YELLOW}Step 7: Installing SQL Server tools...${NC}"
curl https://packages.microsoft.com/config/ubuntu/20.04/prod.list | sudo tee /etc/apt/sources.list.d/msprod.list
sudo apt update
sudo apt install -y mssql-tools unixodbc-dev

# Add to PATH
if ! grep -q "/opt/mssql-tools/bin" ~/.bashrc; then
    echo 'export PATH="$PATH:/opt/mssql-tools/bin"' >> ~/.bashrc
fi

echo -e "${YELLOW}Step 8: Configuring firewall...${NC}"
sudo ufw allow OpenSSH
sudo ufw allow 'Nginx Full'
sudo ufw --force enable

echo ""
echo "╔════════════════════════════════════════════════════════╗"
echo "║   ✅ BASIC SETUP COMPLETE!                            ║"
echo "╚════════════════════════════════════════════════════════╝"
echo ""
echo -e "${GREEN}Next Steps:${NC}"
echo ""
echo "1. Setup SQL Server:"
echo "   ${YELLOW}sudo /opt/mssql/bin/mssql-conf setup${NC}"
echo ""
echo "2. Clone/Upload your project:"
echo "   ${YELLOW}cd ~ && git clone <your-repo> Crypto-Wallet${NC}"
echo ""
echo "3. Install dependencies:"
echo "   ${YELLOW}cd Crypto-Wallet/backend && npm install${NC}"
echo "   ${YELLOW}cd ../frontend && npm install${NC}"
echo ""
echo "4. Configure .env files (see VPS_UBUNTU_SETUP.md)"
echo ""
echo "5. Setup database:"
echo "   ${YELLOW}cd backend && npm run db:setup${NC}"
echo ""
echo "6. Build frontend:"
echo "   ${YELLOW}cd ../frontend && npm run build${NC}"
echo ""
echo "7. Start with PM2:"
echo "   ${YELLOW}cd .. && pm2 start ecosystem.config.js${NC}"
echo "   ${YELLOW}pm2 startup${NC}"
echo "   ${YELLOW}pm2 save${NC}"
echo ""
echo "8. Configure Nginx (see VPS_UBUNTU_SETUP.md)"
echo ""
echo "9. Setup SSL:"
echo "   ${YELLOW}sudo apt install certbot python3-certbot-nginx${NC}"
echo "   ${YELLOW}sudo certbot --nginx -d yourdomain.com${NC}"
echo ""
echo -e "${GREEN}For detailed instructions, see: VPS_UBUNTU_SETUP.md${NC}"
echo ""

