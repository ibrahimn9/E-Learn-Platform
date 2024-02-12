import http from "./http";

const baseUrl = "/submission";

const submit = async (formData, assignmentId) => {
  return await http.post(`${baseUrl}/${assignmentId}`, formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
    });
};

const getStudentAssignments = async () => {
  return await http.get(`${baseUrl}/user`);
};

const getSubmissions = async (assignmentId) => {
  return await http.get(`${baseUrl}/answers/${assignmentId}`);
};

export default {
  submit,
  getStudentAssignments,
  getSubmissions
};
