/**
 * PM2 apps for WoocaPlus user backend.
 *
 * First time:
 *   npm run build
 *   pm2 start ecosystem.config.cjs
 *   pm2 save
 *
 * Later deploys:
 *   bash scripts/pm2-deploy.sh
 *
 * Or only restart worker anytime:
 *   pm2 restart woocaplus-sync-worker
 */
module.exports = {
  apps: [
    {
      name: 'woocaplus-user-backend',
      cwd: __dirname,
      script: 'dist/main.js',
      instances: 1,
      exec_mode: 'fork',
      autorestart: true,
      max_memory_restart: '512M',
      env: {
        NODE_ENV: 'production',
        SYNC_WORKER_ENABLED: 'false',
        SYNC_SCHEDULER_ENABLED: 'true',
        SYNC_QUEUE_ENABLED: 'true',
        LEGACY_SYNC_ENABLED: 'false',
      },
    },
    {
      name: 'woocaplus-sync-worker',
      cwd: __dirname,
      // Wrapper sets SYNC_WORKER_ENABLED=true permanently for this process.
      script: 'scripts/run-sync-worker.cjs',
      instances: 1,
      exec_mode: 'fork',
      autorestart: true,
      max_memory_restart: '512M',
      env: {
        NODE_ENV: 'production',
      },
    },
  ],
};
