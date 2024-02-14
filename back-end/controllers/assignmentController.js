const asyncHandler = require("express-async-handler");
const ApiError = require("../utils/ApiError.js");
const Assignment = require("../models/assignment.model.js");
const File = require("../models/file.model.js");
const path = require("path");
const { canAccessModule } = require("../middlewares/access.js");
const withTransaction = require("../utils/transaction");
const { discardUpload } = require("../utils/files");
const { deleteWithFiles } = require("../utils/storedFiles");
/**-----------------------------------------------
 * @desc    create an assignment, with an optional attached file
 * @route   /api/v1/assignment
 * @method  POST (multipart: name, moduleId, timeEnd, description?, file?)
 * @access  Teacher of the module
------------------------------------------------*/
const createAssignment = asyncHandler(async (req, res, next) => {
  const { moduleId, timeEnd } = req.body;
  const name = (req.body.name || "").trim();
  const description = (req.body.description || "").trim() || null;
  const { file } = req;

  const errors = [];
  if (!name) errors.push("name is required");
  else if (name.length > 255) errors.push("name is too long (max 255 characters)");
  if (!Number.isInteger(Number(moduleId)) || Number(moduleId) < 1) {
    errors.push("moduleId must be a valid module id");
  }
  const endDate = new Date(timeEnd);
  if (!timeEnd || Number.isNaN(endDate.getTime())) errors.push("timeEnd must be a valid date");
  else if (endDate.getTime() <= Date.now()) errors.push("timeEnd must be in the future");
  if (errors.length) {
    discardUpload(file);
    return next(new ApiError(errors.join(", "), 400));
  }

  const uploadedLink = file ? `/uploads/${file.filename}` : null;
  const assignmentId = await withTransaction(async (conn) => {
    const assignment = new Assignment(
      name,
      description,
      req.user.id,
      moduleId,
      endDate,
      uploadedLink
    );
    const [{ insertId }] = await assignment.save(conn);
    if (file) {
      await new File(null, insertId, file.originalname, uploadedLink, "assignment").save(conn);
    }
    return insertId;
  });

  res.status(201).json({ message: "Assignment created successfully", data: { id: assignmentId } });
});

const deleteAssignment = asyncHandler(async (req, res, next) => {
  const [[document]] = await Assignment.findById(req.params.assignmentId);
  if (!document) {
    return next(
      new ApiError(`No Assignment for this id ${req.params.assignmentId}`, 404)
    );
  }
  await deleteWithFiles("assignment", req.params.assignmentId, () =>
    Assignment.deleteById(req.params.assignmentId)
  );
  res.status(204).send();
});
const updateAssignment = asyncHandler(async (req, res, next) => {
  const { name, description, moduleId, timeEnd } = req.body;
  let endDate = null;
  if (timeEnd) {
    endDate = new Date(timeEnd);
    if (Number.isNaN(endDate.getTime())) {
      return next(new ApiError("End time is not a valid date", 400));
    }
    if (endDate.getTime() <= Date.now()) {
      return next(new ApiError("End time must be in the future", 400));
    }
  }
  // moving the assignment requires access to the target module too
  if (moduleId && !(await canAccessModule(req.user, req.role, moduleId))) {
    return next(new ApiError("You do not have access to the target module", 403));
  }
  await Assignment.updateAssignment(
    req.params.assignmentId,
    name,
    description,
    moduleId,
    endDate
  );
  res.status(200).json({ message: "Assignment updated successfully" });
});
const getAssignment = asyncHandler(async (req, res, next) => {
  const [[document]] = await Assignment.findById(req.params.assignmentId);
  if (!document) {
    return next(new ApiError(`There is no Assignment For this Id`, 404));
  }
  res.status(200).json({ data: document });
});
const getAssignments = asyncHandler(async (req, res, next) => {
  const { teacherId, moduleId } = req.query;
  const [result] = await Assignment.fetchAll(teacherId, moduleId);
  res.status(200).json({ data: result });
});

const getStudentAssignments = asyncHandler(async (req, res, next) => {
  const { moduleId } = req.params;
  const [result] = await Assignment.getAll(moduleId);
  res.status(200).json({ data: result });
});
/**-----------------------------------------------
 * @desc    All assignments of the current student, across modules
 * @route   GET /api/v1/assignment/mine
 * @access  Student
------------------------------------------------*/
const getMyAssignments = asyncHandler(async (req, res) => {
  const [rows] = await Assignment.findForStudent(req.user.id);
  res.status(200).json({
    data: rows.map((row) => ({
      ...row,
      submitted: row.submitted === 1,
      deadlinePassed: row.deadlinePassed === 1,
    })),
  });
});

const getAssignmentFile = asyncHandler(async (req, res, next) => {
  const [[file]] = await File.findById(req.params.fileId);
  if (!file) {
    return next(new ApiError("File not found", 404));
  }
  const filePath = path.join(__dirname, "..", "public", file.fileUrl);
  // a missing file on disk becomes a 404 instead of a hanging request
  res.sendFile(filePath, (err) => {
    if (err && !res.headersSent) next(new ApiError("File not found", 404));
  });
});
module.exports = {
  createAssignment,
  getAssignmentFile,
  getAssignment,
  getAssignments,
  updateAssignment,
  deleteAssignment,
  getStudentAssignments,
  getMyAssignments,
};
