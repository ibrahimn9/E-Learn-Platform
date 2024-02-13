const db = require("../config/database");
const logger = require("./logger");

/**
 * Run `work(conn)` inside a single database transaction.
 *
 * Everything done through `conn` is committed together if `work` resolves,
 * or rolled back if it throws. The error is re-thrown so the caller's
 * asyncHandler forwards it to the error middleware (no unhandled rejection).
 */
const withTransaction = async (work) => {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const result = await work(conn);
    await conn.commit();
    return result;
  } catch (err) {
    try {
      await conn.rollback();
    } catch (rollbackErr) {
      logger.error({ err: rollbackErr }, "Transaction rollback failed");
    }
    throw err;
  } finally {
    conn.release();
  }
};

module.exports = withTransaction;
