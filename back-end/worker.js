/**
 * Background worker: runs the jobs queued by the API (video processing,
 * notification emails).
 * Needs REDIS_URL; start one or more with `npm run worker`.
 *
 * While it is connected to Redis it touches HEARTBEAT_FILE every 10 seconds:
 * the container health check (docker-compose.prod.yml) tests how recent the
 * file is, as the worker serves no HTTP.
 */
const fs = require("fs");
const os = require("os");
const path = require("path");
const config = require("./config/index");
const db = require("./config/database");
const logger = require("./utils/logger");
const { startWorker } = require("./jobs/queue");

if (!config.redisUrl) {
  logger.fatal("REDIS_URL is not set: without Redis the API runs jobs itself");
  process.exit(1);
}

const worker = startWorker({ concurrency: config.workerConcurrency });
logger.info({ concurrency: config.workerConcurrency }, "Worker started");

const HEARTBEAT_FILE = path.join(os.tmpdir(), "elearn-worker.alive");
const beat = async () => {
  try {
    const client = await worker.client;
    if (worker.isRunning() && client.status === "ready") {
      const now = new Date();
      await fs.promises.utimes(HEARTBEAT_FILE, now, now).catch(() =>
        fs.promises.writeFile(HEARTBEAT_FILE, "")
      );
    }
  } catch (err) {
    logger.warn({ err }, "Worker heartbeat failed");
  }
};
beat();
const heartbeat = setInterval(beat, 10000);
heartbeat.unref();

const shutdown = async (signal) => {
  logger.info({ signal }, "Worker stopping");
  clearInterval(heartbeat);
  await fs.promises.unlink(HEARTBEAT_FILE).catch(() => {});
  // lets the running job finish, then exits
  await worker.close();
  await db.end();
  process.exit(0);
};
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
