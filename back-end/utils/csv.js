/**
 * CSV for spreadsheets (RFC 4180): fields with a comma, a quote or a line
 * break are quoted, and quotes doubled. Text that starts like a formula
 * (an equals, plus, minus or at sign, a tab, a carriage return) gets a
 * leading apostrophe, so opening the file never runs what a user typed
 * (CSV injection). Numbers stay numbers.
 */
const FORMULA_START = /^[=+\-@\t\r]/;

/** One field: null and undefined are empty. */
const csvField = (value) => {
	if (value === null || value === undefined) return "";
	if (typeof value === "number") return Number.isFinite(value) ? String(value) : "";
	let text = String(value);
	if (FORMULA_START.test(text)) text = `'${text}`;
	return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

/**
 * Rows (arrays of values) as CSV text, lines ended by CRLF. With `bom`, a
 * byte order mark lets Excel read UTF-8 (accents, Arabic names) correctly.
 */
const toCsv = (rows, { bom = false } = {}) =>
	(bom ? "\uFEFF" : "") + rows.map((row) => row.map(csvField).join(",")).join("\r\n") + "\r\n";

module.exports = { csvField, toCsv };
