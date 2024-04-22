/** Assignments, the students' submissions and their evaluation. */
const path = require("path");
const Assignment = require("../models/assignment.model");
const Submission = require("../models/submission.model");
const AssignmentResult = require("../models/assignmentResult.model");
const File = require("../models/file.model");
const ApiError = require("../utils/ApiError");
const withTransaction = require("../utils/transaction");
const { removePublicFile } = require("../utils/files");
const { deleteWithFiles } = require("../utils/storedFiles");
const { assertModuleAccess } = require("./accessService");
const { STORAGE_DIR } = require("../utils/storage");
const notifications = require("./notificationService");


/** A deadline must be a valid date in the future. */
const futureDate = (value) => {
	const date = new Date(value);
	if (Number.isNaN(date.getTime())) throw new ApiError("timeEnd must be a valid date", 400);
	if (date.getTime() <= Date.now()) throw new ApiError("timeEnd must be in the future", 400);
	return date;
};

/** The assignment with this id. 404 when there is none. */
const getAssignment = async (id) => {
	const [[assignment]] = await Assignment.findById(id);
	if (!assignment) throw new ApiError(`No assignment for this id ${id}`, 404);
	return assignment;
};

/**
 * Creates an assignment with an optional attached file (already stored by
 * the upload middleware), then notifies the module's students.
 * @returns {Promise<number>} the assignment id
 */
const createAssignment = async ({ name, description, moduleId, timeEnd, maxGrade }, file, teacherId) => {
	const endDate = futureDate(timeEnd);
	const uploadedLink = file ? `/uploads/${file.filename}` : null;
	const id = await withTransaction(async (conn) => {
		const assignment = new Assignment(
			name.trim(),
			(description || "").trim() || null,
			teacherId,
			moduleId,
			endDate,
			uploadedLink,
			maxGrade ?? 20
		);
		const [{ insertId }] = await assignment.save(conn);
		if (file) {
			await new File(null, insertId, file.originalname, uploadedLink, "assignment").save(conn);
		}
		return insertId;
	});
	await notifications.assignmentCreated({ name: name.trim(), moduleId, timeEnd: endDate });
	return id;
};

/** Moving the assignment to another module needs access to that module too. */
const updateAssignment = async (id, { name, description, moduleId, timeEnd, maxGrade }, user, role) => {
	const endDate = timeEnd ? futureDate(timeEnd) : null;
	if (moduleId) {
		await assertModuleAccess(user, role, moduleId, "You do not have access to the target module");
	}
	if (maxGrade !== undefined) {
		const [[highest]] = await AssignmentResult.highestGrade(id);
		if (highest?.grade > maxGrade) {
			throw new ApiError(`A student already has ${highest.grade}: the maximum grade cannot be lower`, 409);
		}
	}
	await Assignment.updateAssignment(id, name, description, moduleId, endDate, maxGrade);
};

/** Submissions, evaluations and files go with it. */
const deleteAssignment = async (id) => {
	await getAssignment(id);
	await deleteWithFiles("assignment", id, () => Assignment.deleteById(id));
};

/**
 * Assignments by teacher and module; a teacher only lists their own.
 * @param {Record<string, any>} filters  query string fields (validated by the route)
 */
const listAssignments = async ({ teacherId, moduleId }, user, role) => {
	const [rows] = await Assignment.fetchAll(role === "teacher" ? user.id : teacherId, moduleId);
	return rows;
};

/** The assignments of a module. */
const assignmentsOfModule = async (moduleId) => {
	const [rows] = await Assignment.getAll(moduleId);
	return rows;
};

/** Every assignment of the student's modules, with their submission state. */
const assignmentsOfStudent = async (studentId) => {
	const [rows] = await Assignment.findForStudent(studentId);
	return rows.map((row) => ({
		...row,
		submitted: row.submitted === 1,
		deadlinePassed: row.deadlinePassed === 1,
	}));
};

/** Absolute path of an attached file. */
const attachedFilePath = async (fileId) => {
	const [[file]] = await File.findById(fileId);
	if (!file) throw new ApiError("File not found", 404);
	return path.join(STORAGE_DIR, file.fileUrl);
};

/**
 * Saves (or replaces) a student's work until the deadline; locked once
 * the teacher evaluated it. The old file is removed after the commit.
 * @returns {Promise<{ replaced: boolean }>}
 */
const submitWork = async (assignmentId, studentId, file) => {
	if (!file) throw new ApiError("A file is required", 400);
	const [[window]] = await Submission.submissionWindow(assignmentId, studentId);
	if (!window) throw new ApiError("There is no assignment for this id", 404);
	if (window.closed) throw new ApiError("The deadline of this assignment has passed", 403);
	if (window.evaluated) {
		throw new ApiError("Your submission was already evaluated and cannot be changed", 409);
	}
	const fileUrl = `/uploads/${file.filename}`;
	const [[existing]] = await Submission.findByStudentIdAndAssignmentId(assignmentId, studentId);
	try {
		await withTransaction(async (conn) => {
			if (existing) {
				await Submission.replaceLink(existing.id, fileUrl, conn);
				await File.deleteSubmissionFiles(assignmentId, studentId, conn);
			} else {
				await new Submission(assignmentId, studentId, 1, fileUrl).save(conn);
			}
			await new File(studentId, assignmentId, file.originalname, fileUrl, "submission").save(conn);
		});
	} catch (err) {
		if (err.code === "ER_DUP_ENTRY") throw new ApiError("Your submission is already being saved", 409);
		throw err;
	}
	if (existing) removePublicFile(existing.submitLink);
	return { replaced: Boolean(existing) };
};

/** Every submission a student handed in. */
const submissionsOfStudent = async (studentId) => {
	const [rows] = await Submission.findByStudentId(studentId);
	return rows;
};

/** Every student's submission for the assignment, with its evaluation. */
const submissionsOfAssignment = async (assignmentId) => {
	const [rows] = await Submission.findByAssignmentId(assignmentId);
	return rows;
};

/**
 * Records (or changes) the evaluation of a student's submission: a grade
 * out of the assignment's maximum, written feedback, or both (an older
 * free-text status is still accepted).
 * @returns {Promise<{ created: boolean }>}
 */
const evaluate = async (assignmentId, { studentId, grade, feedback, status }, graderId = null) => {
	const assignment = await getAssignment(assignmentId);
	if (grade !== undefined && grade !== null && grade > assignment.maxGrade) {
		const error = new ApiError(`The grade must be at most ${assignment.maxGrade}`, 400);
		error.details = { errors: [{ field: "grade", message: error.message }] };
		throw error;
	}
	const [[submission]] = await Submission.findByStudentIdAndAssignmentId(assignmentId, studentId);
	if (!submission) throw new ApiError("There is no submission for that", 404);
	const [existing] = await AssignmentResult.findByAssignmentAndStudent(assignmentId, studentId);
	// one evaluation per student and assignment: the upsert stays correct
	// even when two evaluations of the same pair race each other
	await new AssignmentResult(assignmentId, studentId, {
		status: status || null,
		grade: grade ?? null,
		feedback: feedback?.trim() || null,
		gradedBy: graderId,
	}).upsert();
	await notifications.workGraded({
		studentId,
		assignment,
		grade: grade ?? null,
		feedback: feedback?.trim() || null,
		regraded: existing.length > 0,
	});
	return { created: existing.length === 0 };
};

/** The grades given for an assignment. */
const evaluationsOfAssignment = async (assignmentId) => {
	const [rows] = await AssignmentResult.findByAssignmentId(assignmentId);
	return rows;
};

module.exports = {
	getAssignment,
	createAssignment,
	updateAssignment,
	deleteAssignment,
	listAssignments,
	assignmentsOfModule,
	assignmentsOfStudent,
	attachedFilePath,
	submitWork,
	submissionsOfStudent,
	submissionsOfAssignment,
	evaluate,
	evaluationsOfAssignment,
};
