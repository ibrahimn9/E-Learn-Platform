const asyncHandler = require("express-async-handler");
const ApiError = require("../utils/ApiError.js");
const Quiz = require("../model/quiz.model.js");
const Question = require("../model/question.model.js");
const Option = require("../model/option.model.js");
const Result = require("../model/result.model.js");
const studentQuizzes = require("../model/quiz_student-association.model.js");
const Student = require("../model/student.model.js");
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
  for (const question of questions) {
    const response = responses.find((r) => r.questionId == question.id);
    if (response) {
      const [rightAnswers] = await Option.getRightOptionsOfQuestion(question.id);
      const ids = rightAnswers.map((value) => value.id);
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
    msg: `You got ${userScore} of ${result.score_total}`,
    userScore,
    Total: result.score_total,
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
  res.status(200).json(results);
});

/**-----------------------------------------------
 * @desc    every student's result for a quiz
 * @route   /api/v1/quiz/:quizId/result
 * @method  GET
 * @access  Teacher of the module
------------------------------------------------*/
const getQuizResults = asyncHandler(async (req, res) => {
  const [results] = await Quiz.getQuizResults(req.quizId);
  res.status(200).json(results);
});

const getPassedStudents = asyncHandler(async (req, res, next) => {
  // Get the quiz ID from the request parameters
  const { quizId } = req.params;

  try {
    // Query the database to get the list of students who passed the quiz
    let passedStudents = await Result.getPassedStudents(quizId);
	passedStudents = passedStudents[0]
 

    // Create an array to store the details of passed students
    const passedStudentsDetails = [];

    // Iterate through the passedStudents array to get details of each student
    for (const student of passedStudents) {
      // Query the database to get the details of each student
      let studentDetails = await Student.findById(student.studentId);
	  studentDetails = studentDetails[0][0]

      // Push the student details along with the score to the array
      passedStudentsDetails.push({
        fullName: studentDetails.fullname,
        email: studentDetails.email,
        groupeNumber: studentDetails.groupeNumber,
        score: student.score,
      });
    }

    // Return the list of passed students
    res.status(200).json(passedStudentsDetails);
  } catch (error) {
    // Handle errors
    return next(new ApiError("Failed to retrieve passed students", 500));
  }
});

module.exports = { submitResult, getUserResults, getQuizResults, getPassedStudents };
