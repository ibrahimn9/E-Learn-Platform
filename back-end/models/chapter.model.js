const db = require("../config/database");

class Chapter {
  constructor(title, description, moduleId) {
    this.title = title;
    this.description = description || null;
    this.moduleId = moduleId;
  }
  save() {
    return db.execute(
      `INSERT INTO chapters (title,description,module_id) VALUES (?,?,?) `,
      [this.title, this.description, this.moduleId]
    );
  }
  static getAllByModuleId(moduleId) {
    return db.execute(`SELECT * FROM chapters WHERE module_id = ?`, [moduleId]);
  }
  /** Chapters of several modules in one query. */
  static getAllByModuleIds(moduleIds) {
    if (!moduleIds.length) return Promise.resolve([[]]);
    return db.query("SELECT * FROM chapters WHERE module_id IN (?) ORDER BY id", [moduleIds]);
  }
  static deleteById(chapterId) {
    return db.execute("DELETE FROM chapters where id=?", [chapterId]);
  }
}

module.exports = Chapter;
