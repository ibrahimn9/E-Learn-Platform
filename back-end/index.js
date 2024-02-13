/**
 * Entry point: waits for the database, then starts the HTTP server.
 * The application itself is defined in app.js.
 */
const http = require("http");
const app = require("./app");
const config = require("./config");
const { waitForDatabase } = require("./utils/dbReady");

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

// Event => list =>callback(err)
// Handle rejection outside express
process.on("unhandledRejection", (err) => {
  console.error(`UnhandledRejection Errors: ${err.name} | ${err.message}`);
  // just in case of the current request
  server.close(() => {
    console.error(`Shutting down....`);
    process.exit(1);
  });
});
