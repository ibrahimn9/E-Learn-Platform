import http from "./http";

const baseUrl = "/class";

const getAll = async () => {
  return http.get(`${baseUrl}`);
};

export default {
  getAll,
};
