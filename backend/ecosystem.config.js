module.exports = {
  apps: [
    {
      name: 'blockdigit-backend',
      script: './src/server.js',
      instances: 1,
      exec_mode: 'fork',
      autorestart: true,
      watch: false,
      max_memory_restart: '1G',
      env: {
        NODE_ENV: 'production',
        PORT: 5000
      },
      error_file: './logs/backend-error.log',
      out_file: './logs/backend-out.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      merge_logs: true,
      time: true,
      // Restart on crash
      min_uptime: '10s',
      max_restarts: 10,
      // Kill timeout
      kill_timeout: 5000
    }
  ]
};
