const asyncHandler = require("express-async-handler");
const ApiError = require("../utils/ApiError.js");
const Quiz = require("../model/quiz.model.js");
const Question = require("../model/question.model.js");
const Option = require("../model/option.model.js");
const withTransaction = require("../utils/transaction");
const StudentQuiz = require("../model/quiz_student-association.model.js");
const { assertQuizAttemptAllowed } = require("../utils/quizRules");
const setQuizIdToBody = (req, res, next) => {
  // Nested Route
  if (!req.body.quiz) req.body.quiz = req.params.quizId;
  next();
};
// Insert one question and its options using the given transaction connection
const saveQuestionWithOptions = async (conn, idQuiz, text, note, options = []) => {
  const [{ insertId: questionId }] = await new Question(idQuiz, text, note).save(conn);
  for (const item of options) {
    await new Option(questionId, item.isCorrect, item.text).save(conn);
  }
};

const addSingleQuestion = asyncHandler(async (req, res, next) => {
  const { questionText, note, options, idQuiz } = req.body;
  // 1-check if the quizId Is valid
  const [[data]] = await Quiz.findById(idQuiz);
  if (!data) {
    return next(new ApiError(`There is no Quiz For this Id `, 404));
  }
  // 2- save the question and its options together
  await withTransaction((conn) =>
    saveQuestionWithOptions(conn, idQuiz, questionText, note, options)
  );
  res.status(200).json({ msg: "Question Added" });
});

const addMultipleQuestion = asyncHandler(async (req, res, next) => {
  const { questions, options, idQuiz } = req.body;
  const [[data]] = await Quiz.findById(idQuiz);
  if (!data) {
    return next(new ApiError(`There is no Quiz For this Id `, 404));
  }
  // 2- all questions and their options are saved, or none of them
  await withTransaction(async (conn) => {
    for (const [index, question] of questions.entries()) {
      await saveQuestionWithOptions(
        conn,
        idQuiz,
        question.text,
        question.note,
        (options && options[index]) || []
      );
    }
  });
  res.status(200).json({ msg: "Questions Added" });
});
const updateQuestion = asyncHandler(async (req, res, next) => {
  const { note, questionText, options } = req.body || {};
  const { questionId } = req.params;
  const [[result]] = await Question.findById(questionId);
  if (!result) {
    return next(new ApiError(`There is no Question for this `, 404));
  }
  await withTransaction(async (conn) => {
    if (options) {
      // replace all the options of this question
      await Option.deleteByQuestionId(questionId, conn);
      for (const item of options) {
        await new Option(questionId, item.isCorrect, item.text).save(conn);
      }
    }
    await Question.updateQuestion(questionId, note, questionText, conn);
  });
  res.status(200).json({ msg: "updated Successfully" });
});
const deleteQuestion = asyncHandler(async (req, res, next) => {
  const [[document]] = await Question.findById(req.params.questionId);
  if (!document) {
    return next(
      new ApiError(`No Question for this id ${req.params.questionId}`, 404)
    );
  }
  try {
    await Option.deleteByQuestionId(req.params.questionId);
    await Question.deleteById(req.params.questionId);
  } catch (err) {
    return next(err);
  }
  res.status(204).send();
});
const getQuestionsQuiz = asyncHandler(async (req, res, next) => {
  const { quiz } = req.body;
  // Only teachers may see which options are correct
  const showAnswers = req.role === "teacher";
  let total = 0;
  const [result] = await Question.findQuestionsByQuiz(quiz);
  await Promise.all(
    result.map(async (item, index) => {
      total += item.note;
      const [options] = await Question.findOptions(item.id);
      result[index].options = showAnswers
        ? options
        : options.map(({ isCorrect, ...option }) => option);
      result[index].optionsIds = options.map((value) => value.id);
    })
  );
  res.status(200).json({ questions: result, scoreTotal: total });
});

const getQuestionsQuizStudent = asyncHandler(async (req, res, next) => {
  const { idQuiz } = req.params;
  // A student opening the quiz starts their attempt (the timer runs on the server)
  if (req.role === "student") {
    await assertQuizAttemptAllowed(idQuiz, req.user.id);
    await StudentQuiz.markStarted(idQuiz, req.user.id);
  }
  let total = 0;
  const [result] = await Question.findQuestionsByQuiz(idQuiz);
  await Promise.all(
    result.map(async (item, index) => {
      total += item.note;
      const [options] = await Question.findOptions(item.id);
      result[index].options = options.map((option) => option.optionText);
      result[index].optionsIds = options.map((value) => value.id);
    })
  );
  res.status(200).json({ questions: result, scoreTotal: total });
});

module.exports = {
  addSingleQuestion,
  setQuizIdToBody,
  addMultipleQuestion,
  updateQuestion,
  deleteQuestion,
  getQuestionsQuiz,
  getQuestionsQuizStudent
};
