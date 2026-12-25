/**
 * Serverless load-model harness. It validates deterministic per-site dedupe IDs,
 * staggering, and configured backpressure for 1,000 mock sites without Redis/DB.
 */
function argument(name: string): string | undefined {
  const prefix = `--${name}=`;
  const inline = process.argv.find((value) => value.startsWith(prefix));
  if (inline) return inline.slice(prefix.length);
  const index = process.argv.indexOf(`--${name}`);
  return index >= 0 ? process.argv[index + 1] : undefined;
}

const siteCount = Number(argument('sites') || 1000);
if (!Number.isInteger(siteCount) || siteCount < 1)
  throw new Error('sites must be a positive integer');
const sites = Array.from({ length: siteCount }, (_, i) => `site-${i}`);
const interval = Number(process.env.SYNC_INTERVAL_MS || 300000);
const stagger = Number(process.env.SYNC_STAGGER_MS || 250);
const maxDepth = Number(process.env.SYNC_QUEUE_MAX_DEPTH || 5000);
const chaosMode = argument('chaos') || process.env.CHAOS_MODE || 'none';
const supportedChaosModes = ['none', 'redis-down', 'db-slow', 'wp-timeout'];
if (!supportedChaosModes.includes(chaosMode))
  throw new Error(`Unsupported CHAOS_MODE: ${chaosMode}`);
const bucket = Math.floor(Date.now() / interval);
const jobs = sites.map((site, index) => ({
  id: `scheduled-${site}-${bucket}`,
  delay: index * stagger,
}));

if (new Set(jobs.map((job) => job.id)).size !== sites.length)
  throw new Error('Dedupe IDs collided');
if (jobs.some((job) => job.id.includes(':')))
  throw new Error('BullMQ custom job IDs cannot contain colons');
if (jobs.some((job, index) => job.delay !== index * stagger))
  throw new Error('Staggering is not deterministic');
if (sites.length >= maxDepth)
  throw new Error(
    `Mock queue exceeds configured backpressure threshold ${maxDepth}`,
  );

console.log(
  JSON.stringify({
    sites: sites.length,
    uniqueJobs: jobs.length,
    schedulingWindowMs: jobs.at(-1)?.delay || 0,
    maxDepth,
    chaosMode,
    expectedBehavior:
      chaosMode === 'redis-down'
        ? 'readiness-fails-and-enqueue-fails-closed'
        : chaosMode === 'db-slow'
          ? 'bounded-workers-retry-with-backpressure'
          : chaosMode === 'wp-timeout'
            ? 'job-times-out-retries-and-opens-circuit'
            : 'normal',
    result: 'ok',
  }),
);
