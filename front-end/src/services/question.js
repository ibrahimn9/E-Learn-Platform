import axios from "axios";

const baseUrl = "http://localhost:3000/api/v1/questions";

const create = async (body) => {
  return axios.post(`${baseUrl}/`, body, { withCredentials: true });
};

const getQuestionByQuiz = async (quizId) => {
  return await axios.get(`${baseUrl}/`, { params: { quizId }, withCredentials: true });
};

const deleteQuestion = async (questionId) => {
  return await axios.delete(`${baseUrl}/${questionId}`, {
    withCredentials: true,
  });
};

const getQuestionsByQuizStudent = async (quizId) => {
    return axios.get(`${baseUrl}/${quizId}/student`, {
      withCredentials: true,
    });
  };

export default {
  create,
  getQuestionByQuiz,
  deleteQuestion,
  getQuestionsByQuizStudent
};
