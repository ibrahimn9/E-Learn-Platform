const db = require("../config/database");
const { containsPattern } = require("../utils/sqlLike");
const { findPage, teacherModuleCondition } = require("../utils/listQuery");

const MODULE_WITH_CLASSES = `
  SELECT m.id, m.editor_id, m.name, m.semester, m.description,
         GROUP_CONCAT(cma.class_id ORDER BY cma.class_id) AS classIds
    FROM modules m
    LEFT JOIN class_modules cma ON cma.module_id = m.id`;

/** "1,3" -> [1, 3] (null when the module has no class -> []) */
const withClassIds = (row) => ({
	...row,
	classIds: row.classIds ? row.classIds.split(",").map(Number) : [],
});
class Module {
	// constructor
	constructor(name, semester, description, editorId) {
		this.name = name;
		this.semester = semester;
		this.description = description;
		this.editorId = editorId;
	}
	save(conn = db) {
		return conn.execute(
			`INSERT INTO modules (name, semester, description, editor_id ) VALUES (?,?,?,?) `,
			[this.name, this.semester, this.description, this.editorId]
		);
	}

	/** The ids of the teachers of a module. */
	static getTeachersFromModuleId(moduleId) {
		return db.execute(
			"SELECT teacher_id FROM  module_teachers WHERE (module_teachers.module_id = ?)",
			[moduleId]
		);
	}

	/** Teacher links of several modules in one query. */
	static getTeachersFromModuleIds(moduleIds) {
		if (!moduleIds.length) return Promise.resolve([[]]);
		return db.query(
			"SELECT module_id, teacher_id FROM module_teachers WHERE module_id IN (?)",
			[moduleIds]
		);
	}

	/** Modules a teacher works on: as a member or as the editor (the access rule). */
	static getModulesOfTeacher(teacherId) {
		return db.execute(
			`SELECT m.*
			   FROM modules m
			  WHERE m.editor_id = ?
			     OR EXISTS (SELECT 1 FROM module_teachers mta
			                 WHERE mta.module_id = m.id AND mta.teacher_id = ?)
			  ORDER BY m.semester, m.name`,
			[teacherId, teacherId]
		);
	}

	/**
	 * Modules with the ids of all their classes, one row per module
	 * (joining the classes directly returned a module once per class).
	 */
	/** `sort` keys of GET /modules. */
	static SORTABLE = { name: "m.name", semester: "m.semester", createdAt: "m.created_at" };

	static SORT_SPEC = { sortable: Module.SORTABLE, defaultSort: "name", tieBreaker: "m.id" };

	/**
	 * Modules matching the filters, one page at a time. A teacher only sees
	 * the modules they work on.
	 * @returns {Promise<{ rows: object[], meta: object }>}
	 */
	static async search({ name, editorId, classId, semester, teacherId }, options) {
		const pattern = containsPattern(name);
		const params = [
			pattern, pattern,
			editorId || null, editorId || null,
			semester || null, semester || null,
			classId || null, classId || null,
		];
		let scope = "";
		if (teacherId) {
			scope = `AND ${teacherModuleCondition("m.id")}`;
			params.push(teacherId, teacherId);
		}
		const page = await findPage(
			`${MODULE_WITH_CLASSES}
			 WHERE (m.name LIKE ? OR ? IS NULL)
			   AND (m.editor_id = ? OR ? IS NULL)
			   AND (m.semester = ? OR ? IS NULL)
			   AND (? IS NULL OR EXISTS (SELECT 1 FROM class_modules f
			                             WHERE f.module_id = m.id AND f.class_id = ?))
			   ${scope}
			 GROUP BY m.id`,
			params,
			options
		);
		return { ...page, rows: page.rows.map(withClassIds) };
	}
	/** One module with the ids of its classes. */
	static async findById(id) {
		const [rows] = await db.execute(
			`${MODULE_WITH_CLASSES} WHERE m.id = ? GROUP BY m.id`,
			[id]
		);
		return [rows.map(withClassIds)];
	}
	/** The modules a cohort follows. */
	static getModulesByCohortId(cohorteId) {
		return db.execute(
			`SELECT modules.*
       FROM modules
       JOIN module_cohorts ON modules.id = module_cohorts.module_id
       WHERE module_cohorts.cohort_id = ?`,
			[cohorteId]
		);
	}
	/** Deletes a module with everything published in it (foreign keys). */
	static deleteById(id) {
		return db.execute("DELETE FROM modules WHERE id = ?", [id]);
	}

	/**
	 * Changes the name, description, semester and editor given; a missing value keeps the stored one.
	 */
	static updateEditor(name, description, semester, editorId, id, conn = db) {
		name = name || null;
		description = description || null;
		editorId = editorId || null;
		semester = semester || null;
		return conn.execute(
			`UPDATE modules
SET name = CASE WHEN ? IS NULL THEN name ELSE ? END,
    description = CASE WHEN ? IS NULL THEN description ELSE ? END,
    semester = CASE WHEN ? IS NULL THEN semester ELSE ? END,
    editor_id = CASE WHEN ? IS NULL THEN editor_id ELSE ? END
WHERE id = ?;`,
			[
				name,
				name,
				description,
				description,
				semester,
				semester,
				editorId,
				editorId,
				id,
			]
		);
	}
	/** The modules of a student: those followed by their cohort. */
	static getModulesByStudentId(idStudent) {
		return db.execute(
			`SELECT DISTINCT modules.*
      FROM modules
      JOIN module_cohorts ON modules.id = module_cohorts.module_id
      JOIN cohorts ON module_cohorts.cohort_id = cohorts.id
      JOIN student_profiles sp ON sp.cohort_id = cohorts.id
      WHERE sp.user_id = ?`,
			[idStudent]
		);
	}
	/** The cohorts of a class that takes the module: they follow it once it is created. */
	static fetchCohortsByClassIdAndModuleId(moduleId, classId, conn = db) {
		return conn.execute(
			"SELECT cohorts.id FROM modules LEFT JOIN class_modules ON modules.id = class_modules.module_id LEFT JOIN cohorts ON class_modules.class_id = cohorts.class_id WHERE modules.id = ? AND  class_modules.class_id = ? ",
			[moduleId, classId]
		);
	}
}

module.exports = Module;
