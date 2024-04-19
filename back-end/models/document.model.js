const db = require("../config/database");

class Document {
  constructor(title, description, type, file, chapterId) {
    this.title = title;
    this.description = description || null;
    this.type = type;
    this.file = file;
    this.chapterId = chapterId;
  }

  save() {
    return db.execute(
      `INSERT INTO documents (title, description, type, file, chapter_id) VALUES (?, ?, ?, ?, ?)`,
      [this.title, this.description, this.type, this.file, this.chapterId]
    );
  }
  /** Documents of several chapters in one query. */
  static getAllDocumentsForChapters(chapterIds) {
    if (!chapterIds.length) return Promise.resolve([[]]);
    return db.query("SELECT * FROM documents WHERE chapter_id IN (?) ORDER BY id", [chapterIds]);
  }
  /** Deletes a document record; the caller removes its file. */
  static deleteById(idDocument) {
    return db.execute("DELETE FROM documents where id=?", [idDocument]);
  }
}

module.exports = Document;
