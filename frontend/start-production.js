#!/usr/bin/env node

/**
 * Production startup script for Next.js
 * Checks if build exists, builds if needed, then starts
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const nextDir = path.join(__dirname, '.next');
const manifestPath = path.join(nextDir, 'prerender-manifest.json');

// Check if build exists
if (!fs.existsSync(nextDir) || !fs.existsSync(manifestPath)) {
  console.log('📦 Build not found. Building frontend...');
  try {
    execSync('npm run build', { 
      stdio: 'inherit',
      cwd: __dirname 
    });
    console.log('✅ Build completed successfully');
  } catch (error) {
    console.error('❌ Build failed:', error.message);
    process.exit(1);
  }
} else {
  console.log('✅ Build found. Starting server...');
}

// Start the server
const { spawn } = require('child_process');
const next = spawn('node', ['node_modules/next/dist/bin/next', 'start', '-p', process.env.PORT || '3000'], {
  stdio: 'inherit',
  cwd: __dirname
});

next.on('error', (error) => {
  console.error('❌ Failed to start Next.js:', error);
  process.exit(1);
});

next.on('exit', (code) => {
  process.exit(code || 0);
});

