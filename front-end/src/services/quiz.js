import axios from "axios";

const baseUrl = "http://localhost:3000/api/v1/quiz";

const getQuizByModule = async (moduleId) => {
  return axios.get(`${baseUrl}/module/${moduleId}`, {
    withCredentials: true,
  });
};

const createQuiz = async (body) => {
  return axios.post(`${baseUrl}/`, body, {
    withCredentials: true,
  });
};

const getQuestionsByQuiz = async (quizId) => {
  return axios.get(`${baseUrl}/${quizId}/questions`, {
    withCredentials: true,
  });
};



export default {
  getQuizByModule,
  createQuiz,
  getQuestionsByQuiz,
};
