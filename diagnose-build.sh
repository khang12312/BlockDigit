#!/bin/bash

# Frontend Build Diagnostic Script
# Run: bash diagnose-build.sh

echo "🔍 Diagnosing Frontend Build Issues..."
echo ""

cd /var/www/Crypto-Wallet/frontend || exit 1

echo "📁 Checking .next directory..."
if [ -d ".next" ]; then
    echo "✅ .next directory exists"
    echo ""
    echo "📋 Contents of .next directory:"
    ls -la .next/ | head -20
    echo ""
    
    # Check for key files
    echo "🔍 Checking for required files:"
    [ -f ".next/prerender-manifest.json" ] && echo "✅ prerender-manifest.json exists" || echo "❌ prerender-manifest.json MISSING"
    [ -f ".next/BUILD_ID" ] && echo "✅ BUILD_ID exists" || echo "❌ BUILD_ID MISSING"
    [ -d ".next/server" ] && echo "✅ server directory exists" || echo "❌ server directory MISSING"
    [ -d ".next/static" ] && echo "✅ static directory exists" || echo "❌ static directory MISSING"
    
    echo ""
    echo "📊 Directory sizes:"
    du -sh .next 2>/dev/null || echo "   Cannot read .next"
    du -sh .next/server 2>/dev/null || echo "   No server directory"
    du -sh .next/static 2>/dev/null || echo "   No static directory"
else
    echo "❌ .next directory does NOT exist"
    echo "   Build was never completed or was deleted"
fi

echo ""
echo "📦 Checking package.json..."
[ -f "package.json" ] && echo "✅ package.json exists" || echo "❌ package.json MISSING"

echo ""
echo "🌍 Checking environment..."
[ -f ".env.local" ] && echo "✅ .env.local exists" || echo "⚠️  .env.local MISSING (may cause build issues)"

echo ""
echo "📦 Checking node_modules..."
if [ -d "node_modules" ]; then
    echo "✅ node_modules exists"
    [ -d "node_modules/next" ] && echo "✅ Next.js installed" || echo "❌ Next.js NOT installed"
else
    echo "❌ node_modules MISSING - need to run npm install"
fi

echo ""
echo "🔧 Node.js version:"
node --version

echo ""
echo "📦 npm version:"
npm --version

echo ""
echo "💡 Recommendation:"
if [ ! -d ".next" ] || [ ! -f ".next/BUILD_ID" ]; then
    echo "   → Run: rm -rf .next && npm run build"
else
    echo "   → Build appears incomplete, try: rm -rf .next && npm run build"
fi

