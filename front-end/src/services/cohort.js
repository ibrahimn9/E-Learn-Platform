import axios from "axios";

const baseUrl = "http://localhost:3000/api/v1/cohort";

// Optional filters; empty values are not sent
const getAll = async (groupNumber, className, specialty) => {
  const params = {};
  if (groupNumber) params.groupNumber = groupNumber;
  if (className) params.className = className;
  if (specialty) params.specialty = specialty;
  return axios.get(`${baseUrl}`, { params, withCredentials: true });
};

const createCohort = async (body) => {
  return axios.post(`${baseUrl}`, body, {
    withCredentials: true,
  });
};

const deleteCohort = async (cohortId) => {
  return axios.delete(`${baseUrl}/${cohortId}`, {
    withCredentials: true,
  });
};

const editCohort = async (cohortId, body) => {
  return axios.put(`${baseUrl}/${cohortId}`, body, {
    withCredentials: true,
  });
};

const getCohortById = async (id) => {
  return axios.get(`${baseUrl}/${id}`, { withCredentials: true });
};

export default {
  getAll,
  createCohort,
  deleteCohort,
  editCohort,
  getCohortById
};
