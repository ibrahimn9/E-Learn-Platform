const mysql = require("mysql2");
const config = require("./index");

// Promise based pool so queries can be used with async/await.
const pool = mysql
	.createPool({
		host: config.db.host,
		port: config.db.port,
		user: config.db.user,
		password: config.db.password,
		database: config.db.database,
	})
	.promise();

module.exports = pool;
