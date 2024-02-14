const db = require("../config/database");
const { containsPattern } = require("../utils/sqlLike");
const { findPage, teacherModuleCondition } = require("../utils/listQuery");

const SELECT_MOOC = `
  SELECT moocs.id, moocs.title, moocs.description, moocs.link, moocs.thumbnail,
         moocs.idModule, modules.name, modules.semester, teachers.fullName
    FROM moocs
    LEFT JOIN modules ON modules.id = moocs.idModule
    LEFT JOIN teachers ON teachers.id = modules.idEditor`;
class Mooc {
	// constructor
	constructor(title, description, link, idModule) {
		this.title = title;
		this.description = description;
		this.link = link;
		this.idModule = idModule;
	}
	save() {
		return db.execute(
			`INSERT INTO moocs (title,description,link,idModule) VALUES (?,?,?,?) `,
			[this.title, this.description, this.link, this.idModule]
		);
	}
	/** `sort` keys of GET /moocs. */
	static SORTABLE = { title: "moocs.title", module: "modules.name", createdAt: "moocs.created_at" };

	static SORT_SPEC = { sortable: Mooc.SORTABLE, defaultSort: "createdAt", defaultOrder: "desc", tieBreaker: "moocs.id" };

	/** MOOCs by title/description, one page at a time; a teacher only sees their modules'. */
	static search({ title, description, moduleId, teacherId }, options) {
		const titlePattern = containsPattern(title);
		const descriptionPattern = containsPattern(description);
		const params = [
			titlePattern, titlePattern,
			descriptionPattern, descriptionPattern,
			moduleId || null, moduleId || null,
		];
		let scope = "";
		if (teacherId) {
			scope = `AND ${teacherModuleCondition("moocs.idModule")}`;
			params.push(teacherId, teacherId);
		}
		return findPage(
			`${SELECT_MOOC}
			  WHERE (moocs.title LIKE ? OR ? IS NULL)
			    AND (moocs.description LIKE ? OR ? IS NULL)
			    AND (moocs.idModule = ? OR ? IS NULL)
			    ${scope}`,
			params,
			options
		);
	}
	static findById(id) {
		return db.execute(
			`${SELECT_MOOC} WHERE moocs.id = ?`,
			[id]
		);
	}
  static fetchByModuleId(id) {
    return db.execute(
			`${SELECT_MOOC} WHERE moocs.idModule = ? ORDER BY moocs.id DESC`,
			[id]
		);
  }

	static updateMooc(title, description, id) {
		description = description || null;
		title = title || null;
		return db.execute(
			"UPDATE moocs SET description = IFNULL(?, description),  title = IFNULL(?, title) WHERE id = ?",
			[description, title, id]
		);
	}

	static setThumbnail(id, thumbnail) {
		return db.execute("UPDATE moocs SET thumbnail = ? WHERE id = ?", [thumbnail, id]);
	}

	static deleteById(id) {
		return db.execute("DELETE FROM  moocs WHERE id = ?", [id]);
	}
}

module.exports = Mooc;
