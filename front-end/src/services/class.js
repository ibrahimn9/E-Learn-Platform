import http from "./http";

const getAll = () => http.get("/classes");

/** A new class: its year (`2CS` or `3CS`) and its specialty. */
const create = (body) => http.post("/classes", body);

export default {
  getAll,
  create,
};
