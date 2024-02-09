const fs = require("fs");
const path = require("path");

const PUBLIC_DIR = path.join(__dirname, "..", "public");

/** Delete a file multer stored for a request that is then rejected. */
const discardUpload = (file) => {
  if (file && file.path) fs.promises.unlink(file.path).catch(() => {});
};

/**
 * Delete a stored file from its public URL ("/uploads/x.pdf").
 * Only the uploads and videos folders are touched, by base name, so a
 * crafted URL cannot reach other paths.
 */
const removePublicFile = (url) => {
  if (!url) return;
  const match = /^\/?(uploads|videos|img)\/([^/\\]+)$/.exec(url);
  if (!match) return;
  fs.promises.unlink(path.join(PUBLIC_DIR, match[1], path.basename(match[2]))).catch(() => {});
};

module.exports = { discardUpload, removePublicFile };
