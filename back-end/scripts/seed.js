#!/usr/bin/env node
/**
 * Seeds the database with a minimal, verified demo data set:
 * one admin, one teacher, one student, a class, a cohort and a module.
 *
 * Credentials come from the environment (SEED_*). When a password is not
 * provided a random one is generated and printed once. Running the script
 * again is safe: existing rows (matched by email / unique keys) are reused.
 *
 * Usage: npm run db:seed
 */
const crypto = require("crypto");
const bcrypt = require("bcrypt");
const mysql = require("mysql2/promise");
const config = require("../config/index");

const env = process.env;
const randomPassword = () => `${crypto.randomBytes(6).toString("base64url")}9a`;

const accounts = {
	admin: {
		fullName: env.SEED_ADMIN_NAME || "Platform Admin",
		email: env.SEED_ADMIN_EMAIL || "admin@elearn.local",
		password: env.SEED_ADMIN_PASSWORD || randomPassword(),
	},
	teacher: {
		fullName: env.SEED_TEACHER_NAME || "Demo Teacher",
		email: env.SEED_TEACHER_EMAIL || "teacher@elearn.local",
		password: env.SEED_TEACHER_PASSWORD || randomPassword(),
	},
	student: {
		fullName: env.SEED_STUDENT_NAME || "Demo Student",
		email: env.SEED_STUDENT_EMAIL || "student@elearn.local",
		password: env.SEED_STUDENT_PASSWORD || randomPassword(),
	},
};

async function upsertUser(conn, table, user, extra = {}) {
	const [[existing]] = await conn.execute(
		`SELECT id FROM ${table} WHERE email = ?`,
		[user.email]
	);
	if (existing) return { id: existing.id, created: false };
	const hash = await bcrypt.hash(user.password, 12);
	const columns = ["fullName", "email", "password", "isVerified", ...Object.keys(extra)];
	const values = [user.fullName, user.email, hash, true, ...Object.values(extra)];
	const [result] = await conn.execute(
		`INSERT INTO ${table} (${columns.join(", ")}) VALUES (${columns.map(() => "?").join(", ")})`,
		values
	);
	return { id: result.insertId, created: true };
}

async function findOrInsert(conn, selectSql, selectParams, insertSql, insertParams) {
	const [[row]] = await conn.execute(selectSql, selectParams);
	if (row) return row.id;
	const [result] = await conn.execute(insertSql, insertParams);
	return result.insertId;
}

async function seed() {
	const conn = await mysql.createConnection({
		host: config.db.host,
		port: config.db.port,
		user: config.db.user,
		password: config.db.password,
		database: config.db.database,
		timezone: "Z", // same UTC handling as the app (config/database.js)
	});
	await conn.query("SET time_zone = '+00:00'");
	const created = [];
	try {
		await conn.beginTransaction();

		const admin = await upsertUser(conn, "admins", accounts.admin);
		if (admin.created) created.push(["admin", accounts.admin]);

		const classId = await findOrInsert(
			conn,
			"SELECT id FROM classes WHERE name = ? AND specialty = ?",
			["2CS", "ISI"],
			"INSERT INTO classes (name, specialty) VALUES (?, ?)",
			["2CS", "ISI"]
		);
		const cohortId = await findOrInsert(
			conn,
			"SELECT id FROM cohorts WHERE idClass = ? AND groupeNumber = ?",
			[classId, 1],
			"INSERT INTO cohorts (groupeNumber, idClass, adminCreator) VALUES (?, ?, ?)",
			[1, classId, admin.id]
		);

		const teacher = await upsertUser(conn, "teachers", accounts.teacher, {
			adminCreator: admin.id,
		});
		if (teacher.created) created.push(["teacher", accounts.teacher]);

		const student = await upsertUser(conn, "students", accounts.student, {
			adminCreator: admin.id,
			idCohorte: cohortId,
		});
		if (student.created) created.push(["student", accounts.student]);

		const moduleId = await findOrInsert(
			conn,
			"SELECT id FROM modules WHERE name = ?",
			["Software Engineering"],
			"INSERT INTO modules (name, semester, description, idEditor) VALUES (?, ?, ?, ?)",
			["Software Engineering", "S1", "Demo module created by the seed script", teacher.id]
		);
		await conn.execute(
			"INSERT IGNORE INTO module_teacher_association (idTeacher, idModule) VALUES (?, ?)",
			[teacher.id, moduleId]
		);
		await conn.execute(
			"INSERT IGNORE INTO class_module_association (idModule, idClass) VALUES (?, ?)",
			[moduleId, classId]
		);
		await conn.execute(
			"INSERT IGNORE INTO module_cohorte_association (idModule, idCohorte) VALUES (?, ?)",
			[moduleId, cohortId]
		);
		await conn.execute(
			"INSERT IGNORE INTO cohorte_teacher_association (idTeacher, idCohorte) VALUES (?, ?)",
			[teacher.id, cohortId]
		);

		await conn.commit();
	} catch (err) {
		await conn.rollback();
		throw err;
	} finally {
		await conn.end();
	}

	if (!created.length) {
		console.log("Seed data already present, nothing to do.");
		return;
	}
	console.log("Seeded accounts (store these passwords, they are not shown again):");
	created.forEach(([role, user]) =>
		console.log(`  ${role.padEnd(8)} ${user.email}  /  ${user.password}`)
	);
}

seed().catch((err) => {
	console.error(`Seeding failed: ${err.message}`);
	process.exit(1);
});
