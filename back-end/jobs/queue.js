/**
 * Background jobs. With REDIS_URL set, jobs go to a BullMQ queue and are run
 * by `npm run worker` (one or more processes, retried on failure). Without
 * Redis, for development and tests, they run one at a time in the API
 * process, after the response has been sent.
 */
const config = require("../config/index");
const logger = require("../utils/logger");
const path = require("path");
const Mooc = require("../models/mooc.model");
const { processVideo } = require("./videoProcessor");
const { sendNotificationEmails } = require("./notificationEmails");

const QUEUE_NAME = "background-jobs";
const handlers = {
  "process-video": processVideo,
  "send-notification-emails": sendNotificationEmails,
};

let queue = null;
let inlineChain = Promise.resolve();
let pendingInline = 0;

/** BullMQ connection options from REDIS_URL. */
const connection = () => {
  const url = new URL(config.redisUrl);
  return {
    host: url.hostname,
    port: Number(url.port) || 6379,
    username: url.username || undefined,
    password: url.password || undefined,
    // required by BullMQ workers (blocking commands)
    maxRetriesPerRequest: null,
  };
};

const getQueue = () => {
  if (!queue) {
    const { Queue } = require("bullmq");
    queue = new Queue(QUEUE_NAME, { connection: connection() });
  }
  return queue;
};

/**
 * Schedules a job.
 * @param {"process-video" | "send-notification-emails"} name
 * @param {object} data
 */
const enqueue = async (name, data) => {
  if (!handlers[name]) throw new Error(`Unknown job "${name}"`);
  if (config.redisUrl) {
    await getQueue().add(name, data, {
      attempts: 3,
      backoff: { type: "exponential", delay: 10000 },
      removeOnComplete: 1000,
      removeOnFail: 5000,
    });
    return;
  }
  pendingInline += 1;
  inlineChain = inlineChain
    .then(async () => {
      await handlers[name](data);
    })
    .catch((err) => logger.error({ err, job: name }, "Background job failed"))
    .finally(() => {
      pendingInline -= 1;
    });
};

/** Starts a BullMQ worker (the `npm run worker` process). */
const startWorker = ({ concurrency = 1 } = {}) => {
  const { Worker } = require("bullmq");
  const worker = new Worker(QUEUE_NAME, (job) => handlers[job.name](job.data), {
    connection: connection(),
    concurrency,
  });
  worker.on("failed", (job, err) =>
    logger.error({ err, jobId: job && job.id, attempts: job && job.attemptsMade }, "Job failed")
  );
  return worker;
};

/**
 * Without Redis, jobs live in memory: videos left "processing" by a stopped
 * API are queued again at startup. (BullMQ keeps its jobs in Redis.)
 */
const recoverInterruptedJobs = async () => {
  if (config.redisUrl) return 0;
  const [rows] = await Mooc.findProcessing();
  for (const row of rows) {
    await enqueue("process-video", { moocId: row.id, filename: path.basename(row.link) });
  }
  if (rows.length) logger.info({ count: rows.length }, "Re-queued interrupted video processing");
  return rows.length;
};

/** Waits for in-process jobs, then closes the Redis connection (shutdown). */
const closeQueue = async () => {
  await inlineChain;
  if (queue) await queue.close();
};

module.exports = {
  enqueue,
  startWorker,
  closeQueue,
  recoverInterruptedJobs,
  pendingJobs: () => pendingInline,
  QUEUE_NAME,
};
