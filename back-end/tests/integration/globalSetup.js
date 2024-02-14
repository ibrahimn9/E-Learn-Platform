/**
 * Recreate the test database from the migrations once per test run.
 * The database name must end in "_test": this never touches real data.
 */
require("./env");
const mysql = require("mysql2/promise");

module.exports = async () => {
	const config = require("../../config/index");
	const { database } = config.db;
	if (!/_test$/.test(database)) {
		throw new Error(`Refusing to reset "${database}": the test database name must end with _test`);
	}
	const conn = await mysql.createConnection({
		host: config.db.host,
		port: config.db.port,
		user: config.db.user,
		password: config.db.password,
	});
	await conn.query(`DROP DATABASE IF EXISTS \`${database}\``);
	await conn.end();

	const { run } = require("../../scripts/migrate");
	// keep the migration list out of the test output
	const log = console.log;
	const write = process.stdout.write;
	console.log = () => {};
	process.stdout.write = () => true;
	try {
		await run();
	} finally {
		console.log = log;
		process.stdout.write = write;
	}
};
