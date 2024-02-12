import http from "./http";

const baseUrl = "/questions";

const create = async (body) => {
  return http.post(`${baseUrl}/`, body);
};

const getQuestionByQuiz = async (quizId) => {
  return await http.get(`${baseUrl}/`, { params: { quizId } });
};

const deleteQuestion = async (questionId) => {
  return await http.delete(`${baseUrl}/${questionId}`);
};

const getQuestionsByQuizStudent = async (quizId) => {
    return http.get(`${baseUrl}/${quizId}/student`);
  };

export default {
  create,
  getQuestionByQuiz,
  deleteQuestion,
  getQuestionsByQuizStudent
};
