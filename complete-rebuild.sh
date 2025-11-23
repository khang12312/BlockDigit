#!/bin/bash

# Complete Frontend Rebuild Script
# This will do a clean rebuild from scratch
# Run: bash complete-rebuild.sh

set -e  # Exit on error

echo "🔧 Complete Frontend Rebuild"
echo "============================"
echo ""

cd /var/www/Crypto-Wallet || exit 1

# Stop frontend
echo "🛑 Step 1: Stopping frontend process..."
pm2 stop crypto-wallet-frontend 2>/dev/null || true
pm2 delete crypto-wallet-frontend 2>/dev/null || true
echo "✅ Frontend stopped"
echo ""

# Navigate to frontend
cd frontend || exit 1

# Clean everything
echo "🧹 Step 2: Cleaning old build files..."
rm -rf .next
rm -rf node_modules/.cache
rm -rf .swc
rm -rf out
echo "✅ Cleaned build artifacts"
echo ""

# Check environment
echo "🌍 Step 3: Checking environment..."
if [ ! -f ".env.local" ]; then
    echo "⚠️  .env.local not found - creating from example..."
    if [ -f "env.local.example" ]; then
        cp env.local.example .env.local
        echo "✅ Created .env.local from example"
        echo "⚠️  IMPORTANT: Edit .env.local with your production values!"
    else
        echo "❌ env.local.example not found"
        echo "   Creating basic .env.local..."
        cat > .env.local << 'EOF'
NEXT_PUBLIC_API_URL=https://blockdigit.io/api/v1
NEXT_PUBLIC_APP_URL=https://blockdigit.io
NEXT_PUBLIC_FRONTEND_URL=https://blockdigit.io
EOF
        echo "✅ Created basic .env.local"
    fi
else
    echo "✅ .env.local exists"
fi
echo ""

# Check dependencies
echo "📦 Step 4: Checking dependencies..."
if [ ! -d "node_modules" ]; then
    echo "   Installing dependencies..."
    npm install
    if [ $? -ne 0 ]; then
        echo "❌ npm install failed"
        exit 1
    fi
    echo "✅ Dependencies installed"
else
    echo "✅ node_modules exists"
    # Check if Next.js is installed
    if [ ! -d "node_modules/next" ]; then
        echo "   Next.js missing, installing..."
        npm install
    fi
fi
echo ""

# Build
echo "🔨 Step 5: Building frontend (this may take 3-5 minutes)..."
echo "   Using increased memory: NODE_OPTIONS=--max-old-space-size=4096"
echo ""

export NODE_OPTIONS="--max-old-space-size=4096"
npm run build

# Check build result
if [ $? -ne 0 ]; then
    echo ""
    echo "❌ Build failed!"
    echo "   Check the error messages above"
    exit 1
fi

echo ""
echo "✅ Build command completed"
echo ""

# Verify build
echo "🔍 Step 6: Verifying build..."
BUILD_VALID=true

if [ ! -d ".next" ]; then
    echo "❌ .next directory missing"
    BUILD_VALID=false
else
    echo "✅ .next directory exists"
fi

if [ ! -f ".next/BUILD_ID" ] && [ ! -f ".next/prerender-manifest.json" ]; then
    echo "❌ Required build files missing"
    echo "   Checking what's in .next:"
    ls -la .next/ | head -10
    BUILD_VALID=false
else
    if [ -f ".next/BUILD_ID" ]; then
        echo "✅ BUILD_ID exists"
        cat .next/BUILD_ID
        echo ""
    fi
    if [ -f ".next/prerender-manifest.json" ]; then
        echo "✅ prerender-manifest.json exists"
    fi
fi

if [ -d ".next/server" ]; then
    echo "✅ server directory exists"
else
    echo "⚠️  server directory missing (may be normal for some Next.js configs)"
fi

if [ -d ".next/static" ]; then
    echo "✅ static directory exists"
else
    echo "⚠️  static directory missing"
fi

echo ""

if [ "$BUILD_VALID" = false ]; then
    echo "❌ Build verification failed!"
    echo "   The build may have completed but is incomplete"
    echo "   Check the build output above for errors"
    exit 1
fi

echo "✅ Build verification passed!"
echo ""

# Go back to root
cd /var/www/Crypto-Wallet

# Start with PM2
echo "🚀 Step 7: Starting with PM2..."
pm2 start ecosystem.config.js

# Check status
echo ""
echo "📊 Current Status:"
pm2 status

echo ""
echo "📋 Frontend logs (last 20 lines):"
pm2 logs crypto-wallet-frontend --lines 20 --nostream

echo ""
echo "✅ Rebuild complete!"
echo ""
echo "💡 Next steps:"
echo "   - Monitor: pm2 logs crypto-wallet-frontend"
echo "   - Check: pm2 status"
echo "   - Save: pm2 save"

