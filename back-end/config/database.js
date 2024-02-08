const mysql = require("mysql2");
const config = require("./index");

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
});

pool.on("connection", (connection) => {
	connection.query(UTC_SESSION);
});

// Promise based pool so queries can be used with async/await.
module.exports = pool.promise();
module.exports.UTC_SESSION = UTC_SESSION;
