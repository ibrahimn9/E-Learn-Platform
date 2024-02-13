const bcrypt = require("bcrypt");
const db = require("../../../config/database");

/** Passwords of the fixture accounts (they satisfy the password policy). */
const PASSWORDS = {
	admin: "Admin12345",
	teacher: "Teacher12345",
	student: "Student12345",
};

const TABLES_TO_KEEP = new Set(["schema_migrations"]);

/**
 * Empty every table (FK checks are off on this connection only).
 * DELETE is much faster than TRUNCATE on small InnoDB tables; tests use
 * the ids returned by seedSchool, never hard-coded ones.
 */
const resetDatabase = async () => {
	const conn = await db.getConnection();
	try {
		const [rows] = await conn.query(
			"SELECT table_name AS name FROM information_schema.tables WHERE table_schema = DATABASE()"
		);
		await conn.query("SET FOREIGN_KEY_CHECKS = 0");
		for (const { name } of rows) {
			if (!TABLES_TO_KEEP.has(name)) await conn.query(`DELETE FROM \`${name}\``);
		}
		await conn.query("SET FOREIGN_KEY_CHECKS = 1");
	} finally {
		conn.release();
	}
};

const insert = async (sql, params) => (await db.query(sql, params))[0].insertId;

/**
 * A small school:
 * - one admin who created everything,
 * - class 2CS with cohorts G1 and G2,
 * - module "Databases" taught to G1 by `teacher` (also its editor),
 * - `student` in G1 (sees the module), `outsiderStudent` in G2 (does not),
 * - `outsiderTeacher` who teaches nothing.
 */
const seedSchool = async () => {
	await resetDatabase();
	const hash = async (password) => bcrypt.hash(password, 4); // fast in tests
	const ids = {};
	ids.admin = await insert(
		"INSERT INTO admins (fullName, email, password, isVerified) VALUES (?, ?, ?, 1)",
		["Test Admin", "admin@test.local", await hash(PASSWORDS.admin)]
	);
	const teacherSql =
		"INSERT INTO teachers (fullName, email, password, adminCreator, isVerified) VALUES (?, ?, ?, ?, 1)";
	ids.teacher = await insert(teacherSql, ["Tess Teacher", "teacher@test.local", await hash(PASSWORDS.teacher), ids.admin]);
	ids.outsiderTeacher = await insert(teacherSql, ["Otto Outsider", "otto@test.local", await hash(PASSWORDS.teacher), ids.admin]);

	ids.class = await insert("INSERT INTO classes (name, specialty) VALUES ('2CS', 'ISI')");
	const cohortSql = "INSERT INTO cohorts (idClass, groupeNumber, adminCreator) VALUES (?, ?, ?)";
	ids.cohort = await insert(cohortSql, [ids.class, 1, ids.admin]);
	ids.otherCohort = await insert(cohortSql, [ids.class, 2, ids.admin]);

	const studentSql =
		"INSERT INTO students (fullName, email, password, adminCreator, idCohorte, isVerified) VALUES (?, ?, ?, ?, ?, 1)";
	ids.student = await insert(studentSql, ["Sam Student", "student@test.local", await hash(PASSWORDS.student), ids.admin, ids.cohort]);
	ids.outsiderStudent = await insert(studentSql, ["Olga Outsider", "olga@test.local", await hash(PASSWORDS.student), ids.admin, ids.otherCohort]);

	ids.module = await insert(
		"INSERT INTO modules (name, description, semester, idEditor) VALUES ('Databases', 'SQL and modelling', 'S1', ?)",
		[ids.teacher]
	);
	await db.query("INSERT INTO module_teacher_association (idModule, idTeacher) VALUES (?, ?)", [ids.module, ids.teacher]);
	await db.query("INSERT INTO class_module_association (idModule, idClass) VALUES (?, ?)", [ids.module, ids.class]);
	await db.query("INSERT INTO module_cohorte_association (idModule, idCohorte) VALUES (?, ?)", [ids.module, ids.cohort]);
	await db.query("INSERT INTO cohorte_teacher_association (idCohorte, idTeacher) VALUES (?, ?)", [ids.cohort, ids.teacher]);
	ids.chapter = await insert("INSERT INTO chapters (title, idModule) VALUES ('Normal forms', ?)", [ids.module]);
	return ids;
};

module.exports = { seedSchool, resetDatabase, PASSWORDS };
