const db = require("../config/database");

class Chapter {
  constructor(title, description, idModule) {
    this.title = title;
    this.description = description || null;
    this.idModule = idModule;
  }
  save() {
    return db.execute(
      `INSERT INTO chapters (title,description,idModule) VALUES (?,?,?) `,
      [this.title, this.description, this.idModule]
    );
  }
  static getAllByModuleId(idModule) {
    return db.execute(`SELECT * FROM chapters WHERE idModule = ?`, [idModule]);
  }
  /** Chapters of several modules in one query. */
  static getAllByModuleIds(moduleIds) {
    if (!moduleIds.length) return Promise.resolve([[]]);
    return db.query("SELECT * FROM chapters WHERE idModule IN (?) ORDER BY id", [moduleIds]);
  }
  static deleteById(idChapter) {
    return db.execute("DELETE FROM chapters where id=?", [idChapter]);
  }
}

module.exports = Chapter;
