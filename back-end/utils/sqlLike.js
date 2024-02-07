/**
 * "contains" pattern for SQL LIKE, or null when there is nothing to search.
 * The user's text is escaped so %, _ and \ match literally.
 */
const containsPattern = (value) => {
  if (value === undefined || value === null) return null;
  const text = String(value).trim();
  if (!text) return null;
  return `%${text.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
};

module.exports = { containsPattern };
