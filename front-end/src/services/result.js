import http from "./http";

const baseUrl = "/quiz";

const submitResult = async (body) => {
  return await http.post(`${baseUrl}/${body.quizId}/result`, body);
};

const getUserResults = async (moduleId) => {
  return await http.get(
    `/result/module/${moduleId}`
  );
};

const getPassedStudents = async (quizId) => {
  return await http.get(
    `/result/quiz/${quizId}/students`
  );
};

export default {
  submitResult,
  getUserResults,
  getPassedStudents,
};
