const ApiError = require("../utils/ApiError");
const asyncHandler = require("express-async-handler");
const Submission = require("../model/submission.model.js");
const File = require("../model/file.model.js");

const submitAssignment = asyncHandler(async (req, res, next) => {
  try {
    const fileType = "submission";
    const file = req.file;

    if (!file) {
      return next(new ApiError("Aucun fichier soumis", 400));
    }

    // multer already stored the file under a safe, unique name
    const fileUrl = `/uploads/${file.filename}`;

    // Save submission
    const submission = new Submission(
      req.params.assignmentId,
      req.user.id,
      1,
      fileUrl // save local URL
    );
    await submission.save();

    // Save file metadata
    const newFile = new File(
      req.user.id,
      req.params.assignmentId,
      file.originalname,
      fileUrl,
      fileType
    );
    await newFile.save();

    res.status(200).json({ msg: "Submission ajoutée avec succès" });
  } catch (error) {
    next(error);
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
