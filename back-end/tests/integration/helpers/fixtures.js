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
	const userSql =
		"INSERT INTO users (full_name, email, password, role, created_by, is_verified) VALUES (?, ?, ?, ?, ?, 1)";
	ids.admin = await insert(userSql, ["Test Admin", "admin@test.local", await hash(PASSWORDS.admin), "admin", null]);
	ids.teacher = await insert(userSql, ["Tess Teacher", "teacher@test.local", await hash(PASSWORDS.teacher), "teacher", ids.admin]);
	ids.outsiderTeacher = await insert(userSql, ["Otto Outsider", "otto@test.local", await hash(PASSWORDS.teacher), "teacher", ids.admin]);

	ids.class = await insert("INSERT INTO classes (name, specialty) VALUES ('2CS', 'ISI')");
	const cohortSql = "INSERT INTO cohorts (class_id, group_number, created_by) VALUES (?, ?, ?)";
	ids.cohort = await insert(cohortSql, [ids.class, 1, ids.admin]);
	ids.otherCohort = await insert(cohortSql, [ids.class, 2, ids.admin]);

	const addStudent = async (fullName, email, cohortId) => {
		const id = await insert(userSql, [fullName, email, await hash(PASSWORDS.student), "student", ids.admin]);
		await db.query("INSERT INTO student_profiles (user_id, cohort_id) VALUES (?, ?)", [id, cohortId]);
		return id;
	};
	ids.student = await addStudent("Sam Student", "student@test.local", ids.cohort);
	ids.outsiderStudent = await addStudent("Olga Outsider", "olga@test.local", ids.otherCohort);

	ids.module = await insert(
		"INSERT INTO modules (name, description, semester, editor_id) VALUES ('Databases', 'SQL and modelling', 'S1', ?)",
		[ids.teacher]
	);
	await db.query("INSERT INTO module_teachers (module_id, teacher_id) VALUES (?, ?)", [ids.module, ids.teacher]);
	await db.query("INSERT INTO class_modules (module_id, class_id) VALUES (?, ?)", [ids.module, ids.class]);
	await db.query("INSERT INTO module_cohorts (module_id, cohort_id) VALUES (?, ?)", [ids.module, ids.cohort]);
	await db.query("INSERT INTO cohort_teachers (cohort_id, teacher_id) VALUES (?, ?)", [ids.cohort, ids.teacher]);
	ids.chapter = await insert("INSERT INTO chapters (title, module_id) VALUES ('Normal forms', ?)", [ids.module]);
	return ids;
};

module.exports = { seedSchool, resetDatabase, PASSWORDS };
