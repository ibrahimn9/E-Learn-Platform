#!/usr/bin/env node
/**
 * Minimal SQL migration runner.
 *
 * Applies every `db/migrations/NNN_name.sql` file that has not been applied
 * yet, in lexical order, and records it in the `schema_migrations` table.
 * The database itself is created when it does not exist.
 *
 * Usage:
 *   npm run db:migrate          apply pending migrations
 *   npm run db:migrate -- --status   list applied / pending migrations
 */
const fs = require("fs");
const path = require("path");
const mysql = require("mysql2/promise");
const config = require("../config/index");

const MIGRATIONS_DIR = path.join(__dirname, "..", "db", "migrations");

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Connects, retrying while MySQL is still starting (DB_CONNECT_RETRIES). */
async function connectWithRetry(options) {
	const { retries, delayMs } = config.db.connect;
	for (let attempt = 1; ; attempt++) {
		try {
			return await mysql.createConnection(options);
		} catch (err) {
			const transient = ["ECONNREFUSED", "ENOTFOUND", "EAI_AGAIN", "ETIMEDOUT", "PROTOCOL_CONNECTION_LOST"];
			if (attempt > retries || !transient.includes(err.code)) throw err;
			console.log(`MySQL not reachable (${err.code}), retry ${attempt}/${retries} in ${delayMs / 1000}s...`);
			await sleep(delayMs);
		}
	}
}

async function connect() {
	const base = {
		host: config.db.host,
		port: config.db.port,
		user: config.db.user,
		password: config.db.password,
		multipleStatements: true,
		timezone: "Z", // same UTC handling as the app (config/database.js)
	};
	const admin = await connectWithRetry(base);
	const charset = "CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci";
	await admin.query(`CREATE DATABASE IF NOT EXISTS \`${config.db.database}\` ${charset}`);
	// A database made beforehand (MYSQL_DATABASE in docker, a hosting panel)
	// has the server's default collation, utf8mb4_0900_ai_ci on MySQL 8: the
	// tables of the migrations that name none would get it, and comparing their
	// text with that of the tables that do fails. Existing tables keep theirs.
	await admin.query(`ALTER DATABASE \`${config.db.database}\` ${charset}`);
	await admin.end();
	const conn = await mysql.createConnection({ ...base, database: config.db.database });
	await conn.query("SET time_zone = '+00:00'");
	return conn;
}

async function run({ statusOnly = false } = {}) {
	const conn = await connect();
	try {
		await conn.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
			name VARCHAR(255) PRIMARY KEY,
			applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
		)`);
		const [rows] = await conn.query("SELECT name FROM schema_migrations");
		const applied = new Set(/** @type {import("mysql2").RowDataPacket[]} */ (rows).map((row) => row.name));
		const files = fs
			.readdirSync(MIGRATIONS_DIR)
			.filter((file) => file.endsWith(".sql"))
			.sort();

		if (statusOnly) {
			files.forEach((file) =>
				console.log(`${applied.has(file) ? "[x]" : "[ ]"} ${file}`)
			);
			return;
		}

		const pending = files.filter((file) => !applied.has(file));
		if (!pending.length) {
			console.log("Database is up to date.");
			return;
		}
		for (const file of pending) {
			const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, file), "utf8");
			process.stdout.write(`Applying ${file} ... `);
			await conn.query(sql);
			await conn.query("INSERT INTO schema_migrations (name) VALUES (?)", [file]);
			console.log("done");
		}
	} finally {
		await conn.end();
	}
}

if (require.main === module) {
	run({ statusOnly: process.argv.includes("--status") }).catch((err) => {
		console.error(`\nMigration failed: ${err.message}`);
		process.exit(1);
	});
}

module.exports = { run };
