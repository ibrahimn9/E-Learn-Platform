const ApiError = require("../utils/ApiError");
const asyncHandler = require("express-async-handler");
const Submission = require("../models/submission.model.js");
const File = require("../models/file.model.js");
const withTransaction = require("../utils/transaction");
const { discardUpload, removePublicFile } = require("../utils/files");

/**-----------------------------------------------
 * @desc    submit (or replace) the current student's work for an assignment
 *          until its deadline; locked once the teacher evaluated it
 * @route   /api/v1/submission/:assignmentId
 * @method  POST
 * @access  Student of the module
------------------------------------------------*/
const submitAssignment = asyncHandler(async (req, res, next) => {
  const { file } = req;
  if (!file) {
    return next(new ApiError("A file is required", 400));
  }
  const { assignmentId } = req.params;
  const studentId = req.user.id;
  try {
    const [[window]] = await Submission.submissionWindow(assignmentId, studentId);
    if (!window) throw new ApiError("There is no assignment for this id", 404);
    if (window.closed) throw new ApiError("The deadline of this assignment has passed", 403);
    if (window.evaluated) {
      throw new ApiError("Your submission was already evaluated and cannot be changed", 409);
    }

    // multer already stored the file under a safe, unique name
    const fileUrl = `/uploads/${file.filename}`;
    const [[existing]] = await Submission.findByStudentIdAndAssignmentId(assignmentId, studentId);
    await withTransaction(async (conn) => {
      if (existing) {
        await Submission.replaceLink(existing.id, fileUrl, conn);
        await File.deleteSubmissionFiles(assignmentId, studentId, conn);
      } else {
        await new Submission(assignmentId, studentId, 1, fileUrl).save(conn);
      }
      await new File(studentId, assignmentId, file.originalname, fileUrl, "submission").save(conn);
    });
    if (existing) removePublicFile(existing.submitLink);

    res
      .status(existing ? 200 : 201)
      .json({ message: existing ? "Submission updated" : "Submission saved" });
  } catch (err) {
    discardUpload(file);
    if (err.code === "ER_DUP_ENTRY") {
      return next(new ApiError("Your submission is already being saved", 409));
    }
    throw err;
  }
});
const showUserSubmission = asyncHandler(async (req, res) => {
  // the current student's own submissions
  const [result] = await Submission.findByStudentId(req.user.id);
  res.status(200).json({ data: result });
});
const showAssignmentSubmission = asyncHandler(async (req, res) => {
  // every student's submission for this assignment (teacher view)
  const [result] = await Submission.findByAssignmentId(req.params.assignmentId);
  res.status(200).json({ data: result });
});
module.exports = {
  submitAssignment,
  showUserSubmission,
  showAssignmentSubmission,
};
