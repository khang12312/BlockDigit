const path = require('path');
const fs = require('fs');

// Ensure logs directory exists
const logsDir = path.join(__dirname, 'logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
  console.log('✅ Created logs directory');
}

// Check if frontend build exists (check for required build files)
const frontendNextPath = path.join(__dirname, 'frontend', '.next');
const prerenderManifestPath = path.join(__dirname, 'frontend', '.next', 'prerender-manifest.json');
const buildManifestPath = path.join(__dirname, 'frontend', '.next', 'BUILD_ID');
// Build is valid if both .next directory exists AND required files are present
const hasFrontendBuild = fs.existsSync(frontendNextPath) && 
                         (fs.existsSync(prerenderManifestPath) || fs.existsSync(buildManifestPath));

const apps = [
  {
    name: 'crypto-wallet-backend',
    cwd: path.join(__dirname, 'backend'),
    script: 'src/server.js',
    instances: 1,
    exec_mode: 'fork',
    env: {
      NODE_ENV: 'production',
      PORT: 5000
    },
    error_file: path.join(__dirname, 'logs', 'backend-error.log'),
    out_file: path.join(__dirname, 'logs', 'backend-out.log'),
    log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
    merge_logs: true,
    autorestart: true,
    watch: false,
    max_memory_restart: '1G',
    min_uptime: '10s',
    max_restarts: 10,
    kill_timeout: 5000
  }
];

// Only add frontend if build exists
if (hasFrontendBuild) {
  apps.push({
    name: 'crypto-wallet-frontend',
    cwd: path.join(__dirname, 'frontend'),
    script: 'node_modules/next/dist/bin/next',
    args: 'start',
    instances: 1,
    exec_mode: 'fork',
    env: {
      NODE_ENV: 'production',
      PORT: 3000
    },
    error_file: path.join(__dirname, 'logs', 'frontend-error.log'),
    out_file: path.join(__dirname, 'logs', 'frontend-out.log'),
    log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
    merge_logs: true,
    autorestart: true,
    watch: false,
    max_memory_restart: '1G',
    min_uptime: '10s',
    max_restarts: 10,
    kill_timeout: 5000
  });
  console.log('✅ Frontend build detected - will start with backend');
} else {
  console.warn('⚠️  Frontend build not found.');
  console.warn('   To build frontend, run: cd frontend && npm run build');
  console.warn('   Backend will start without frontend.');
}

module.exports = { apps };
