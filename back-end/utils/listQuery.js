/**
 * Pagination and sorting for list endpoints.
 *
 *   GET /modules?page=2&limit=20&sort=name&order=desc
 *
 * Pagination is opt-in: without `page` or `limit` the whole list is
 * returned, as the front-end tables expect. `sort` only accepts the keys a
 * route declares (they map to SQL expressions, never to user text), and
 * the id is always the last sort key so pages never overlap.
 */
const db = require("../config/database");

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;

/**
 * @param {object} query  req.query (validated by listValidators)
 * @param {object} spec   { sortable: { key: "sql expression" }, defaultSort, defaultOrder, tieBreaker }
 */
const listOptions = (query, { sortable, defaultSort, defaultOrder = "asc", tieBreaker = "id" }) => {
  const paginate = query.page !== undefined || query.limit !== undefined;
  const limit = paginate ? Math.min(MAX_LIMIT, Number(query.limit) || DEFAULT_LIMIT) : null;
  const page = paginate ? Math.max(1, Number(query.page) || 1) : 1;
  const sort = Object.prototype.hasOwnProperty.call(sortable, query.sort) ? query.sort : defaultSort;
  // the default order belongs to the default sort; an explicit sort is ascending
  const requested = query.order || (query.sort ? "asc" : defaultOrder);
  const order = requested.toLowerCase() === "desc" ? "DESC" : "ASC";
  return {
    paginate,
    page,
    limit,
    offset: paginate ? (page - 1) * limit : 0,
    sort,
    order: order.toLowerCase(),
    orderBy: `${sortable[sort]} ${order}, ${tieBreaker} ASC`,
  };
};

/**
 * Runs a SELECT (without ORDER BY / LIMIT) for one page.
 * @returns {Promise<{ rows: object[], meta: object }>}
 */
const findPage = async (sql, params, options, conn = db) => {
  const ordered = `${sql} ORDER BY ${options.orderBy}`;
  if (!options.paginate) {
    const [rows] = await conn.query(ordered, params);
    return { rows, meta: { total: rows.length, sort: options.sort, order: options.order } };
  }
  const [[{ total }]] = await conn.query(`SELECT COUNT(*) AS total FROM (${sql}) AS counted`, params);
  // limit and offset are integers computed above, never user text
  const [rows] = await conn.query(`${ordered} LIMIT ${options.limit} OFFSET ${options.offset}`, params);
  return {
    rows,
    meta: {
      page: options.page,
      limit: options.limit,
      total,
      totalPages: Math.ceil(total / options.limit),
      sort: options.sort,
      order: options.order,
    },
  };
};

/**
 * SQL condition: `column` is a module the teacher works on (editor or
 * member), the same rule as the access checks. Two parameters: the id twice.
 */
const teacherModuleCondition = (column) =>
  `${column} IN (SELECT m.id FROM modules m
                  WHERE m.idEditor = ?
                     OR EXISTS (SELECT 1 FROM module_teacher_association mta
                                 WHERE mta.idModule = m.id AND mta.idTeacher = ?))`;

module.exports = { listOptions, findPage, teacherModuleCondition, DEFAULT_LIMIT, MAX_LIMIT };
