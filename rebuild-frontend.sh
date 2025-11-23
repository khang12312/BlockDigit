#!/bin/bash

# Rebuild Frontend Script
# Run: bash rebuild-frontend.sh

echo "🔧 Rebuilding Frontend for Production..."
echo ""

cd /var/www/Crypto-Wallet/frontend || exit 1

# Stop frontend if running
echo "🛑 Stopping frontend process..."
pm2 stop crypto-wallet-frontend 2>/dev/null
pm2 delete crypto-wallet-frontend 2>/dev/null

# Clean old build
echo "🧹 Cleaning old build files..."
rm -rf .next
rm -rf node_modules/.cache
rm -rf .swc

# Verify environment file exists
if [ ! -f ".env.local" ]; then
    echo "⚠️  Warning: .env.local not found"
    echo "   Make sure environment variables are set"
fi

# Install dependencies (if needed)
echo "📦 Checking dependencies..."
if [ ! -d "node_modules" ]; then
    echo "   Installing dependencies..."
    npm install
fi

# Build
echo "🔨 Building frontend (this may take 3-5 minutes)..."
echo ""

NODE_OPTIONS="--max-old-space-size=4096" npm run build

# Check build result
if [ $? -eq 0 ]; then
    # Verify required files exist
    if [ -f ".next/prerender-manifest.json" ] || [ -f ".next/BUILD_ID" ]; then
        echo ""
        echo "✅ Frontend build completed successfully!"
        echo ""
        echo "📋 Build verification:"
        ls -lh .next/prerender-manifest.json 2>/dev/null && echo "   ✓ prerender-manifest.json exists" || echo "   ⚠️  prerender-manifest.json missing"
        ls -lh .next/BUILD_ID 2>/dev/null && echo "   ✓ BUILD_ID exists" || echo "   ⚠️  BUILD_ID missing"
        ls -ld .next/server 2>/dev/null && echo "   ✓ Server files exist" || echo "   ⚠️  Server files missing"
        echo ""
        echo "🚀 Next steps:"
        echo "   1. Go back to project root: cd /var/www/Crypto-Wallet"
        echo "   2. Start with PM2: pm2 start ecosystem.config.js"
        echo "   3. Check status: pm2 status"
    else
        echo ""
        echo "❌ Build completed but required files are missing!"
        echo "   The build may have failed silently."
        echo "   Check the build output above for errors."
        exit 1
    fi
else
    echo ""
    echo "❌ Frontend build failed!"
    echo "   Check the error messages above."
    exit 1
fi

