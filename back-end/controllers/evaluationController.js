const ApiError = require("../utils/ApiError");
const asyncHandler = require("express-async-handler");
const AssignmentResult = require("../models/assignmentResult.model");
const Submission = require("../models/submission.model");
const evaluateSubmission = asyncHandler(async (req, res, next) => {
  const { status, studentId } = req.body;
  // The student must have submitted something to be evaluated
  const [[submission]] = await Submission.findByStudentIdAndAssignmentId(
    req.params.assignmentId,
    studentId
    );
    
    
  if (!submission) {
    return next(new ApiError(`There is no submission for that`, 404));
  }

  const [existing] = await AssignmentResult.findByAssignmentAndStudent(
    req.params.assignmentId,
    studentId
  );
  // One evaluation per student and assignment (unique key): the upsert stays
  // correct even when two evaluations of the same pair race each other
  await new AssignmentResult(req.params.assignmentId, studentId, status).upsert();
  if (existing.length) {
    return res.status(200).json({ message: "Evaluation updated successfully" });
  }
  res.status(201).json({ message: "Evaluation added successfully" });
});

const getAssignmentEvaluation = asyncHandler(async (req, res, next) => {
  const [result] = await AssignmentResult.findByAssignmentId(
    req.params.assignmentId
  );
  res.status(200).json({ data: result });
});

module.exports = { getAssignmentEvaluation, evaluateSubmission };
