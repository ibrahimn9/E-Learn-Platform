/**
 * The schema is snake_case, the JavaScript layer camelCase: rows read from
 * MySQL get their keys converted ("cohort_id" -> "cohortId").
 */
const camelKey = (key) =>
  key.includes("_") ? key.replace(/_+([a-z0-9])/g, (match, char) => char.toUpperCase()) : key;

/** A copy of a row with every column name in camelCase. */
const camelizeRow = (row) => {
  const out = {};
  for (const key of Object.keys(row)) out[camelKey(key)] = row[key];
  return out;
};

/**
 * Converts the rows of a mysql2 [rows, fields] result. Results of INSERT,
 * UPDATE and DELETE (a ResultSetHeader, not an array) are returned as is.
 */
const camelizeResult = (result) => {
  const [rows, fields] = result;
  if (!Array.isArray(rows)) return result;
  const converted = rows.map((row) =>
    row && typeof row === "object" && !Array.isArray(row) && !Buffer.isBuffer(row)
      ? camelizeRow(row)
      : row
  );
  return [converted, fields];
};

module.exports = { camelKey, camelizeRow, camelizeResult };
