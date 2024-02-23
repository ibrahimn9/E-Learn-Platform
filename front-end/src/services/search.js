import http from "./http";

/** `{ query, modules, documents, videos }`, each `{ items, more }`. */
const search = (q) => http.get("/search", { params: { q } });

export default { search };
