/**
 * Entry point: waits for the database, then starts the HTTP server.
 * The application itself is defined in app.js.
 */
const http = require("http");
const app = require("./app");
const config = require("./config");
const { waitForDatabase } = require("./utils/dbReady");
const db = require("./config/database");

const PORT = config.port;

const server = http.createServer(app);

// Fail fast: only start accepting requests once the database answers
const start = async () => {
  try {
    await waitForDatabase(config.db.connect);
  } catch (err) {
    console.error(
      `Cannot connect to MySQL at ${config.db.host}:${config.db.port} (${err.code || err.message}). ` +
        "Check the DB_* settings in back-end/.env and that MySQL is running."
    );
    process.exit(1);
  }
  console.log("Connected to database");
  server.listen(PORT, () => {
    console.log(`Server is listening on port ${PORT}`);
  });
};

start();

// Graceful shutdown: stop accepting connections, let in-flight requests
// finish, then close the database pool. A second signal, or a request
// that hangs longer than the grace period, forces the exit.
const SHUTDOWN_GRACE_MS = 10000;
let shuttingDown = false;
const shutdown = (signal, exitCode = 0) => {
  if (shuttingDown) {
    console.error("Forced exit");
    process.exit(1);
  }
  shuttingDown = true;
  console.log(`${signal} received, shutting down...`);
  const timer = setTimeout(() => {
    console.error("Shutdown took too long, forcing exit");
    process.exit(1);
  }, SHUTDOWN_GRACE_MS);
  timer.unref();
  server.close(async () => {
    try {
      await db.end();
    } catch (err) {
      console.error("Closing the database pool failed:", err.message);
    }
    console.log("Shutdown complete");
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
  console.error(`UnhandledRejection: ${err && err.name} | ${err && err.message}`);
  shutdown("unhandledRejection", 1);
});
