/**
 * Entry point: waits for the database, then starts the HTTP server.
 * The application itself is defined in app.js.
 */
const http = require("http");
const app = require("./app");
const config = require("./config/index");
const { waitForDatabase } = require("./utils/dbReady");
const db = require("./config/database");
const logger = require("./utils/logger");
const { closeQueue, recoverInterruptedJobs } = require("./jobs/queue");

const PORT = config.port;

const server = http.createServer(app);

// Fail fast: only start accepting requests once the database answers
const start = async () => {
  try {
    await waitForDatabase(config.db.connect);
  } catch (err) {
    logger.fatal(
      `Cannot connect to MySQL at ${config.db.host}:${config.db.port} (${err.code || err.message}). ` +
        "Check the DB_* settings in back-end/.env and that MySQL is running."
    );
    process.exit(1);
  }
  logger.info("Connected to database");
  await recoverInterruptedJobs().catch((err) =>
    logger.error({ err }, "Re-queuing interrupted videos failed")
  );
  server.listen(PORT, () => {
    logger.info({ port: PORT, env: config.env }, "Server is listening");
  });
};

start();

// Graceful shutdown: stop accepting connections, let in-flight requests
// finish, then close the database pool. A second signal, or a request
// that hangs longer than the grace period, forces the exit.
const SHUTDOWN_GRACE_MS = 10000;
let shuttingDown = false;
// logging must never prevent the exit (stdout may already be closed)
const safeLog = (level, ...args) => {
  try {
    logger[level](...args);
  } catch {
    // ignore
  }
};
const shutdown = (signal, exitCode = 0) => {
  if (shuttingDown) {
    safeLog("error", "Forced exit");
    process.exit(1);
  }
  shuttingDown = true;
  safeLog("info", { signal }, "Shutting down");
  const timer = setTimeout(() => {
    safeLog("error", "Shutdown took too long, forcing exit");
    process.exit(1);
  }, SHUTDOWN_GRACE_MS);
  timer.unref();
  server.close(async () => {
    try {
      // lets the running background job finish (within the grace period)
      await closeQueue();
      await db.end();
    } catch (err) {
      safeLog("error", { err }, "Closing the database pool failed");
    }
    safeLog("info", "Shutdown complete");
    process.exit(exitCode);
  });
  // keep-alive connections would otherwise hold server.close() open
  if (typeof server.closeIdleConnections === "function") server.closeIdleConnections();
};

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

// An unhandled rejection is a bug: log it and restart cleanly (the process
// manager or container runtime starts a fresh instance).
process.on("unhandledRejection", (err) => {
  safeLog("fatal", { err }, "Unhandled promise rejection");
  shutdown("unhandledRejection", 1);
});
