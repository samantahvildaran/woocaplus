/**
 * PM2 / production entry for the sync worker.
 * Sets required flags so you don't pass env vars on every restart.
 *
 *   pm2 start scripts/run-sync-worker.cjs --name woocaplus-sync-worker
 *   pm2 restart woocaplus-sync-worker
 */
process.env.NODE_ENV = process.env.NODE_ENV || 'production';
process.env.SYNC_WORKER_ENABLED = 'true';
process.env.SYNC_SCHEDULER_ENABLED = 'false';
process.env.SYNC_QUEUE_ENABLED = process.env.SYNC_QUEUE_ENABLED || 'true';
process.env.LEGACY_SYNC_ENABLED = 'false';

require('../dist/worker.js');
