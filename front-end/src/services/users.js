import http from "./http";

const baseUrl = "/users";

const getAll = async (role) => {
  const { data } = await http.get(`${baseUrl}?role=${role}`);
  return data;
};

export default {
  getAll,
};
