#!/bin/bash

# Quick Fix Script for VPS Deployment Issues
# Run: bash fix-vps.sh

echo "🔧 Fixing PM2 and Frontend Build Issues..."
echo ""

# Navigate to project root
cd /var/www/Crypto-Wallet || exit 1

# 1. Clean up old PM2 processes
echo "📦 Step 1: Cleaning up old PM2 processes..."
pm2 stop all 2>/dev/null
pm2 delete all 2>/dev/null
pm2 flush 2>/dev/null
echo "✅ PM2 cleaned"

# 2. Ensure logs directory exists
echo "📁 Step 2: Creating logs directory..."
mkdir -p logs
chmod 755 logs
echo "✅ Logs directory ready"

# 3. Check if frontend is built properly
echo "🔍 Step 3: Checking frontend build..."
if [ -f "frontend/.next/prerender-manifest.json" ] || [ -f "frontend/.next/BUILD_ID" ]; then
    echo "✅ Frontend build exists and is complete"
    FRONTEND_BUILT=true
else
    echo "⚠️  Frontend build not found or incomplete"
    echo "🧹 Cleaning old build..."
    cd frontend
    rm -rf .next
    rm -rf node_modules/.cache
    echo "📦 Building frontend (this may take a few minutes)..."
    npm run build
    if [ $? -eq 0 ]; then
        # Verify build is complete
        if [ -f ".next/prerender-manifest.json" ] || [ -f ".next/BUILD_ID" ]; then
            echo "✅ Frontend built successfully"
            FRONTEND_BUILT=true
        else
            echo "❌ Frontend build incomplete - missing required files"
            FRONTEND_BUILT=false
        fi
    else
        echo "❌ Frontend build failed"
        FRONTEND_BUILT=false
    fi
    cd ..
fi

# 4. Start with PM2
echo "🚀 Step 4: Starting applications with PM2..."
pm2 start ecosystem.config.js

# 5. Save PM2 configuration
echo "💾 Step 5: Saving PM2 configuration..."
pm2 save

# 6. Show status
echo ""
echo "📊 Current Status:"
pm2 status

echo ""
echo "✅ Fix complete!"
echo ""
echo "📋 Next steps:"
echo "   - Check logs: pm2 logs"
echo "   - Monitor: pm2 monit"
echo "   - Restart: pm2 restart all"

