const pool = require("../config/database");
const logger = require("./logger");

/** Resolves after `ms` milliseconds. */
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Resolve true if the database answers a trivial query. */
const pingDatabase = async () => {
  try {
    await pool.query("SELECT 1");
    return true;
  } catch (err) {
    return false;
  }
};

/**
 * Wait until the database is reachable, retrying a few times (useful while
 * MySQL is still starting). Throws the last error once retries are used up.
 */
const waitForDatabase = async ({ retries, delayMs }) => {
  for (let attempt = 1; ; attempt++) {
    try {
      await pool.query("SELECT 1");
      return;
    } catch (err) {
      if (attempt > retries) throw err;
      logger.warn(
        `Database not reachable (${err.code || err.message}), retry ${attempt}/${retries} in ${delayMs / 1000}s...`
      );
      await sleep(delayMs);
    }
  }
};

module.exports = { pingDatabase, waitForDatabase };
