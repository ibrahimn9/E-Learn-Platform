import http from "./http";

/**
 * One page of the audit log (admins): `{ data, meta: { page, totalPages, total } }`.
 * Filters: action, entityType, actorId, q, from, to (ISO instants), page.
 */
const list = (params) => http.get("/audit-log", { params });

export default { list };
