const db = require("../config/database");

class Document {
  constructor(title, description, type, file, idChapter) {
    this.title = title;
    this.description = description || null;
    this.type = type;
    this.file = file;
    this.idChapter = idChapter;
  }

  save() {
    return db.execute(
      `INSERT INTO documents (title, description, type, file, idChapter) VALUES (?, ?, ?, ?, ?)`,
      [this.title, this.description, this.type, this.file, this.idChapter]
    );
  }
  /** Documents of several chapters in one query. */
  static getAllDocumentsForChapters(chapterIds) {
    if (!chapterIds.length) return Promise.resolve([[]]);
    return db.query("SELECT * FROM documents WHERE idChapter IN (?) ORDER BY id", [chapterIds]);
  }
  static deleteById(idDocument) {
    return db.execute("DELETE FROM documents where id=?", [idDocument]);
  }
}

module.exports = Document;
