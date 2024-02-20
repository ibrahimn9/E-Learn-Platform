const mysql = require("mysql2");
const config = require("./index");
const { camelizeResult } = require("../utils/camelCase");

/**
 * Every date is handled in UTC, whatever the time zone of the Node process
 * or of the MySQL server:
 * - `timezone: "Z"`: JS Dates are written and read as UTC
 * - `SET time_zone = '+00:00'` on each connection: NOW(), CURRENT_TIMESTAMP
 *   and TIMESTAMP columns are UTC too
 * so values written by the app and comparisons made in SQL use one clock.
 */
const UTC_SESSION = "SET time_zone = '+00:00'";

const pool = mysql.createPool({
	host: config.db.host,
	port: config.db.port,
	user: config.db.user,
	password: config.db.password,
	database: config.db.database,
	connectionLimit: config.db.connectionLimit,
	waitForConnections: true, // queue requests when all connections are busy
	queueLimit: 0,
	timezone: "Z",
	// DECIMAL columns (grades) as numbers, not strings
	decimalNumbers: true,
});

pool.on("connection", (connection) => {
	connection.query(UTC_SESSION);
});

const promisePool = pool.promise();

/**
 * query/execute of a pool or connection, with rows in camelCase: the
 * schema is snake_case (migration 011), the JavaScript layer camelCase.
 */
const withCamelCase = (target) => ({
	query: (...args) => target.query(...args).then(camelizeResult),
	execute: (...args) => target.execute(...args).then(camelizeResult),
});

/** A pooled connection (transactions) with the same camelCase rows. */
const wrapConnection = (conn) => ({
	...withCamelCase(conn),
	beginTransaction: () => conn.beginTransaction(),
	commit: () => conn.commit(),
	rollback: () => conn.rollback(),
	release: () => conn.release(),
});

// Promise based pool so queries can be used with async/await.
module.exports = {
	...withCamelCase(promisePool),
	getConnection: async () => wrapConnection(await promisePool.getConnection()),
	end: () => promisePool.end(),
	/** The raw mysql2 pool, for scripts that need it (keys are not converted). */
	raw: promisePool,
	UTC_SESSION,
};
