/**
 * Background worker: runs the jobs queued by the API (video processing).
 * Needs REDIS_URL; start one or more with `npm run worker`.
 */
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

const shutdown = async (signal) => {
  logger.info({ signal }, "Worker stopping");
  // lets the running job finish, then exits
  await worker.close();
  await db.end();
  process.exit(0);
};
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
