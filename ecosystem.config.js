module.exports = {
  apps: [{
    name: 'fraudout-backend',
    script: 'server/src/index.ts',
    interpreter: 'node',
    interpreter_args: '--loader ts-node/esm',
    instances: 1,
    autorestart: true,
    watch: false,
    max_memory_restart: '1G',
    env: {
      NODE_ENV: 'production',
      PORT: 8080
    },
    error_file: './logs/err.log',
    out_file: './logs/out.log',
    log_file: './logs/combined.log',
    time: true,
    // Auto-restart on crash
    min_uptime: '10s',
    max_restarts: 10,
    // Environment variables
    env_production: {
      NODE_ENV: 'production',
      PORT: 8080
    }
  }]
};
