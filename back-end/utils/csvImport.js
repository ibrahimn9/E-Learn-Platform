const fs = require("fs");
const csv = require("csv-parser");
const bcrypt = require("bcrypt");
const db = require("../config/database");
const withTransaction = require("./transaction");
const { checkPassword } = require("./passwordPolicy");
const { sendInvitation, unusablePassword } = require("./invite");
const ApiError = require("./ApiError");

/** Largest file we accept in one import, in data rows. */
const MAX_ROWS = 1000;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Header spellings we accept (compared lower-cased, without BOM, spaces, "_" or "-")
const HEADER_ALIASES = {
  fullname: "fullName",
  name: "fullName",
  email: "email",
  password: "password",
  classid: "classId",
  class: "classId",
  groupnumber: "groupNumber",
  group: "groupNumber",
  // spellings of older templates
  idclass: "classId",
  groupenumber: "groupNumber",
};

/**
 * Read a CSV file into { headers, rows }: canonical column names and
 * an array of plain objects keyed by them.
 */
const parseCsvFile = (path) =>
  new Promise((resolve, reject) => {
    const rows = [];
    let headers = [];
    const source = fs.createReadStream(path);
    const parser = csv({
      mapHeaders: ({ header }) => {
        const key = header.replace(/^\uFEFF/, "").replace(/[\s_-]+/g, "").toLowerCase();
        return HEADER_ALIASES[key] || null; // unknown columns are dropped
      },
      mapValues: ({ value }) => value.trim(),
    });
    source.on("error", reject);
    parser
      .on("headers", (mapped) => {
        headers = mapped.filter(Boolean);
      })
      .on("data", (row) => {
        rows.push(row);
        if (rows.length > MAX_ROWS) {
          source.destroy();
          parser.destroy();
          reject(new ApiError(`A CSV import is limited to ${MAX_ROWS} rows`, 400));
        }
      })
      .on("error", () => reject(new ApiError("The file is not a valid CSV", 400)))
      .on("end", () => resolve({ headers, rows }));
    source.pipe(parser);
  });

/** Emails that already belong to any account (all roles share the login). */
const findExistingEmails = async (emails) => {
  if (!emails.length) return new Set();
  const marks = emails.map(() => "?").join(",");
  const [rows] = await db.query(
    `SELECT email FROM admins WHERE email IN (${marks})
     UNION SELECT email FROM teachers WHERE email IN (${marks})
     UNION SELECT email FROM students WHERE email IN (${marks})`,
    [...emails, ...emails, ...emails]
  );
  return new Set(rows.map((r) => r.email.toLowerCase()));
};

/**
 * Generic user import.
 * - every row is validated first; any invalid row rejects the whole file
 * - all accounts are inserted in one transaction
 * - rows without a password get an invitation email after the commit
 *
 * `role` options:
 *   label        "student" / "teacher" (also the invitation role)
 *   columns      required columns besides fullName and email
 *   validateRow  async (row, errors) => extra fields for insert, or undefined
 *   insert       (conn, account) => Promise<[ResultSetHeader]>
 */
const importUsers = async ({ filePath, adminId, label, columns = [], validateRow, insert }) => {
  try {
    const { headers, rows } = await parseCsvFile(filePath);
    const missing = ["fullName", "email", ...columns].filter((c) => !headers.includes(c));
    if (missing.length) {
      throw new ApiError(`Missing column(s): ${missing.join(", ")}`, 400);
    }
    if (!rows.length) {
      throw new ApiError("The CSV file has no data rows", 400);
    }

    // 1- validate every row
    const seen = new Set();
    const existing = await findExistingEmails(
      rows.map((r) => (r.email || "").toLowerCase()).filter(Boolean)
    );
    const report = [];
    const accounts = [];
    for (const [index, row] of rows.entries()) {
      const line = index + 2; // line 1 is the header
      const errors = [];
      const email = (row.email || "").toLowerCase();
      if (!row.fullName) errors.push("fullName is required");
      if (!email) errors.push("email is required");
      else if (!EMAIL_RE.test(email)) errors.push("email is not valid");
      else if (seen.has(email)) errors.push("email appears twice in the file");
      else if (existing.has(email)) errors.push("an account with this email already exists");
      seen.add(email);
      if (row.password) {
        const passwordError = checkPassword(row.password);
        if (passwordError) errors.push(passwordError);
      }
      const extra = await validateRow(row, errors);
      if (errors.length) {
        report.push({ line, email: email || null, status: "invalid", errors });
      } else {
        accounts.push({ line, fullName: row.fullName, email, password: row.password, ...extra });
      }
    }
    const invalid = report.filter((r) => r.status === "invalid");
    if (invalid.length) {
      const error = new ApiError(
        `${invalid.length} of ${rows.length} rows are invalid, nothing was imported`,
        400
      );
      error.details = { errors: invalid };
      throw error;
    }

    // 2- hash passwords before opening the transaction (bcrypt is slow)
    for (const account of accounts) {
      account.passwordHash = await bcrypt.hash(account.password || unusablePassword(), 12);
    }

    // 3- insert everything or nothing
    await withTransaction(async (conn) => {
      for (const account of accounts) {
        const [result] = await insert(conn, { ...account, adminCreator: adminId });
        account.id = result.insertId;
      }
    });

    // 4- invite users without a password; a failed email does not undo the import
    const results = [];
    for (const account of accounts) {
      const entry = { line: account.line, email: account.email, status: "created" };
      if (!account.password) {
        try {
          await sendInvitation(account, label);
          entry.invited = true;
        } catch (err) {
          entry.invited = false;
          entry.warning = "invitation email could not be sent; use 'forgot password'";
        }
      }
      results.push(entry);
    }

    const invited = results.filter((r) => r.invited).length;
    const failedInvites = results.filter((r) => r.invited === false).length;
    return {
      message:
        `${results.length} ${label}${results.length === 1 ? "" : "s"} imported` +
        (invited ? `, ${invited} invited by email` : "") +
        (failedInvites ? `, ${failedInvites} invitation(s) failed` : ""),
      summary: { imported: results.length, invited, failedInvites, rows: results },
    };
  } finally {
    // the CSV may contain plaintext passwords: never keep it
    await fs.promises.unlink(filePath).catch(() => {});
  }
};

module.exports = { importUsers, parseCsvFile, MAX_ROWS };
