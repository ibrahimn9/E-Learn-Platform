const db = require("../config/database");
const { containsPattern } = require("../utils/sqlLike");
const { findPage, teacherModuleCondition } = require("../utils/listQuery");

const MODULE_WITH_CLASSES = `
  SELECT m.id, m.idEditor, m.name, m.semester, m.description,
         GROUP_CONCAT(cma.idClass ORDER BY cma.idClass) AS classIds
    FROM modules m
    LEFT JOIN class_module_association cma ON cma.idModule = m.id`;

/** "1,3" -> [1, 3] (null when the module has no class -> []) */
const withClassIds = (row) => ({
	...row,
	classIds: row.classIds ? row.classIds.split(",").map(Number) : [],
});
class Module {
	// constructor
	constructor(name, semester, description, idEditor) {
		this.name = name;
		this.semester = semester;
		this.description = description;
		this.idEditor = idEditor;
	}
	save(conn = db) {
		return conn.execute(
			`INSERT INTO modules (name, semester, description, idEditor ) VALUES (?,?,?,?) `,
			[this.name, this.semester, this.description, this.idEditor]
		);
	}

	static getTeachersFromModuleId(idModule) {
		return db.execute(
			"SELECT idTeacher FROM  module_teacher_association WHERE (module_teacher_association.idModule = ?)",
			[idModule]
		);
	}

	/** Teacher links of several modules in one query. */
	static getTeachersFromModuleIds(moduleIds) {
		if (!moduleIds.length) return Promise.resolve([[]]);
		return db.query(
			"SELECT idModule, idTeacher FROM module_teacher_association WHERE idModule IN (?)",
			[moduleIds]
		);
	}

	/** Modules a teacher works on: as a member or as the editor (the access rule). */
	static getModulesOfTeacher(teacherId) {
		return db.execute(
			`SELECT m.*
			   FROM modules m
			  WHERE m.idEditor = ?
			     OR EXISTS (SELECT 1 FROM module_teacher_association mta
			                 WHERE mta.idModule = m.id AND mta.idTeacher = ?)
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
	static async search({ name, idEditor, idClass, semester, teacherId }, options) {
		const pattern = containsPattern(name);
		const params = [
			pattern, pattern,
			idEditor || null, idEditor || null,
			semester || null, semester || null,
			idClass || null, idClass || null,
		];
		let scope = "";
		if (teacherId) {
			scope = `AND ${teacherModuleCondition("m.id")}`;
			params.push(teacherId, teacherId);
		}
		const page = await findPage(
			`${MODULE_WITH_CLASSES}
			 WHERE (m.name LIKE ? OR ? IS NULL)
			   AND (m.idEditor = ? OR ? IS NULL)
			   AND (m.semester = ? OR ? IS NULL)
			   AND (? IS NULL OR EXISTS (SELECT 1 FROM class_module_association f
			                             WHERE f.idModule = m.id AND f.idClass = ?))
			   ${scope}
			 GROUP BY m.id`,
			params,
			options
		);
		return { ...page, rows: page.rows.map(withClassIds) };
	}
	static async findById(id) {
		const [rows] = await db.execute(
			`${MODULE_WITH_CLASSES} WHERE m.id = ? GROUP BY m.id`,
			[id]
		);
		return [rows.map(withClassIds)];
	}
	static getModulesByCohorteId(cohorteId) {
		return db.execute(
			`SELECT modules.*
       FROM modules
       JOIN module_cohorte_association ON modules.id = module_cohorte_association.idModule
       WHERE module_cohorte_association.idCohorte = ?`,
			[cohorteId]
		);
	}
	static getAll() {
		return db.execute(`
    SELECT * FROM modules
    `);
	}
	static deleteById(id) {
		return db.execute("DELETE FROM modules WHERE id = ?", [id]);
	}

	static updateEditor(name, description, semester, idEditor, id, conn = db) {
		name = name || null;
		description = description || null;
		idEditor = idEditor || null;
		semester = semester || null;
		return conn.execute(
			`UPDATE modules
SET name = CASE WHEN ? IS NULL THEN name ELSE ? END,
    description = CASE WHEN ? IS NULL THEN description ELSE ? END,
    semester = CASE WHEN ? IS NULL THEN semester ELSE ? END,
    idEditor = CASE WHEN ? IS NULL THEN idEditor ELSE ? END
WHERE id = ?;`,
			[
				name,
				name,
				description,
				description,
				semester,
				semester,
				idEditor,
				idEditor,
				id,
			]
		);
	}
	static getModulesByStudentId(idStudent) {
		return db.execute(
			`SELECT DISTINCT modules.*
      FROM modules
      JOIN module_cohorte_association ON modules.id = module_cohorte_association.idModule
      JOIN cohorts ON module_cohorte_association.idCohorte = cohorts.id
      JOIN students ON cohorts.id = students.idCohorte
      WHERE students.id = ?`,
			[idStudent]
		);
	}
	static fetchCohortsByClassIdAndModuleId(idModule, classId, conn = db) {
		return conn.execute(
			"SELECT cohorts.id FROM modules LEFT JOIN class_module_association ON modules.id = class_module_association.idModule LEFT JOIN cohorts ON class_module_association.idClass = cohorts.idClass WHERE modules.id = ? AND  class_module_association.idClass = ? ",
			[idModule, classId]
		);
	}
}

module.exports = Module;
