const asyncHandler = require("express-async-handler");
const groupBy = require("../utils/groupBy");
const ApiError = require("../utils/ApiError.js");
const Quiz = require("../models/quiz.model.js");
const Question = require("../models/question.model.js");
const Option = require("../models/option.model.js");
const Result = require("../models/result.model.js");
const studentQuizzes = require("../models/studentQuiz.model.js");
const { isCorrectAnswer } = require("../utils/quizScoring.js");
const { assertQuizAttemptAllowed } = require("../utils/quizRules.js");
const withTransaction = require("../utils/transaction.js");

/**-----------------------------------------------
 * @desc    submit a student's answers to a quiz
 *          (assigned, open, before the deadline, within the time limit, once)
 * @route   /api/v1/quiz/:quizId/result
 * @method  POST
 * @access  Student
------------------------------------------------*/
const submitResult = asyncHandler(async (req, res, next) => {
  const { quizId } = req;
  const studentId = req.user.id;
  await assertQuizAttemptAllowed(quizId, studentId, { submitting: true });

  // -- Calculate the score
  const [questions] = await Question.getQuestionsIdsAndNote(quizId);
  if (!questions.length) {
    return next(new ApiError("This quiz has no questions to answer", 400));
  }
  const responses = Array.isArray(req.body.responses) ? req.body.responses : [];
  let userScore = 0;
  // every correct option of the quiz in one query
  const [rightOptions] = await Option.getRightOptionsOfQuiz(quizId);
  const rightByQuestion = groupBy(rightOptions, "questionId");
  for (const question of questions) {
    const response = responses.find((r) => Number(r.questionId) === question.id);
    if (response) {
      const ids = (rightByQuestion.get(question.id) || []).map((value) => value.id);
      if (isCorrectAnswer(ids, response.userOptions)) {
        userScore += question.note;
      }
    }
  }

  // -- Save the score and close the attempt together
  try {
    await withTransaction(async (conn) => {
      const [closed] = await studentQuizzes.markSubmitted(quizId, studentId, conn);
      if (closed.affectedRows === 0) {
        throw new ApiError("You already submitted this quiz", 409);
      }
      await new Result(quizId, studentId, userScore).save(conn);
    });
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") {
      return next(new ApiError("You already submitted this quiz", 409));
    }
    throw err;
  }

  const [[result]] = await Quiz.getScoreTotal(quizId);
  res.status(200).json({
    message: `You got ${userScore} of ${result.score_total}`,
    data: { score: userScore, total: result.score_total },
  });
});

/**-----------------------------------------------
 * @desc    the current student's results in a module
 * @route   /api/v1/result/module/:moduleId
 * @method  GET
 * @access  Student
------------------------------------------------*/
const getUserResults = asyncHandler(async (req, res) => {
  const [results] = await Quiz.getStudentModuleResults(req.params.moduleId, req.user.id);
  res.status(200).json({ data: results });
});

/**-----------------------------------------------
 * @desc    every student's result for a quiz
 * @route   /api/v1/quiz/:quizId/result
 * @method  GET
 * @access  Teacher of the module
------------------------------------------------*/
const getQuizResults = asyncHandler(async (req, res) => {
  const [results] = await Quiz.getQuizResults(req.quizId);
  res.status(200).json({ data: results });
});

const getPassedStudents = asyncHandler(async (req, res, next) => {
  const { quizId } = req.params;
  // One JOIN instead of one student lookup per result
  const [rows] = await Result.getPassedStudents(quizId);
  res.status(200).json({
    data: rows.map(({ fullName, email, groupeNumber, score }) => ({
      fullName,
      email,
      groupeNumber,
      score,
    })),
  });
});

module.exports = { submitResult, getUserResults, getQuizResults, getPassedStudents };
