import http from "./http";

const getAll = () => http.get("/classes");

export default {
  getAll,
};
