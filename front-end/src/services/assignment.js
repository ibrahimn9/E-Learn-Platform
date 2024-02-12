import http from "./http";

const baseUrl = "/assignment";

const getAll = async (teacherId, moduleId) => {
  return await http.get(
    `${baseUrl}?teacherId=${teacherId}&moduleId=${moduleId}`
  );
};

const create = async (formData) => {
  return await http.post(`${baseUrl}`, formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
    });
};

// every assignment of the signed-in student, across modules
const getMyAssignments = async () => {
  return http.get(`${baseUrl}/mine`);
};

const getStudentAssignments = async (moduleId) => {
  return http.get(`${baseUrl}/module/${moduleId}`);
};

const submit = async (formData, assignmentId) => {
  return await http.post(`${baseUrl}/${assignmentId}/submission`, formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
    });
};

const evaluateSubmission = async (assignmentId, body) => {
  return await http.post(`${baseUrl}/${assignmentId}/evaluation`, body);
};

export default {
  getAll,
  create,
  getStudentAssignments,
  submit,
  evaluateSubmission,
  getMyAssignments,
};
