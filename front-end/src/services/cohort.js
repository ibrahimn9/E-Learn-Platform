import http from "./http";

const baseUrl = "/cohorts";

// Optional filters; empty values are not sent
const getAll = async (groupNumber, className, specialty) => {
  const params = {};
  if (groupNumber) params.groupNumber = groupNumber;
  if (className) params.className = className;
  if (specialty) params.specialty = specialty;
  return http.get(`${baseUrl}`, { params });
};

const createCohort = async (body) => {
  return http.post(`${baseUrl}`, body);
};

const deleteCohort = async (cohortId) => {
  return http.delete(`${baseUrl}/${cohortId}`);
};

const editCohort = async (cohortId, body) => {
  return http.put(`${baseUrl}/${cohortId}`, body);
};

const getCohortById = async (id) => {
  return http.get(`${baseUrl}/${id}`);
};

export default {
  getAll,
  createCohort,
  deleteCohort,
  editCohort,
  getCohortById,
};
