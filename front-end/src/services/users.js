import http from "./http";

const baseUrl = "/users";

// Without a role, students and teachers are listed together
const getAll = async (role) => {
  const { data } = await http.get(baseUrl, { params: role ? { role } : {} });
  return data;
};

export default {
  getAll,
};
