import http from "./http";

const baseUrl = "/quiz";

const getQuizByModule = async (moduleId) => {
  return http.get(`${baseUrl}/module/${moduleId}`);
};

const createQuiz = async (body) => {
  return http.post(`${baseUrl}/`, body);
};

const getQuestionsByQuiz = async (quizId) => {
  return http.get(`${baseUrl}/${quizId}/questions`);
};



export default {
  getQuizByModule,
  createQuiz,
  getQuestionsByQuiz,
};
