/**
 * Student and teacher accounts managed by an admin: creation (one by one
 * or from a CSV file), updates, deletion and the user directory.
 */
const User = require("../models/user.model");
const Student = require("../models/student.model");
const Teacher = require("../models/teacher.model");
const Cohort = require("../models/cohort.model");
const Class = require("../models/class.model");
const ApiError = require("../utils/ApiError");
const logger = require("../utils/logger");
const { importUsers } = require("../utils/csvImport");
const { sendInvitation, unusablePassword } = require("../utils/invite");

/** The cohort of a class and group number, or a 404. */
const findCohort = async (classId, groupNumber) => {
	const [[cohort]] = await Cohort.getCohortIdByClassAndGroupNumber(classId, groupNumber);
	if (!cohort) {
		throw new ApiError(`There is no group ${groupNumber} in class ${classId}`, 404);
	}
	return cohort.id;
};

/** Throws a 409 when another account already uses this email. */
const assertEmailFree = async (email) => {
	if (await User.emailTaken(email)) {
		throw new ApiError("An account with this email already exists", 409);
	}
};

/**
 * Without a password the new user chooses one through an emailed link.
 * The account stays created when the email fails (same rule as imports).
 * @returns {Promise<boolean>} whether the invitation was sent
 */
const invite = async (account, role) => {
	try {
		await sendInvitation(account, role);
		return true;
	} catch (err) {
		logger.warn({ err, role, userId: account.id }, "Invitation email failed");
		return false;
	}
};

/**
 * Creates one account. `invited` is null when a password was given.
 * @param {"student" | "teacher"} role
 * @param {import("../models/user.model").NewAccount} account
 * @param {number} adminId
 * @returns {Promise<{ id: number, invited: boolean|null }>}
 */
const createAccount = async (role, { fullName, email, password, cohortId }, adminId) => {
	await assertEmailFree(email);
	const Model = role === "student" ? Student : Teacher;
	const id = await Model.create({
		fullName,
		email,
		password: password || unusablePassword(),
		createdBy: adminId,
		cohortId,
	});
	const invited = password ? null : await invite({ id, fullName, email }, role);
	return { id, invited };
};

/**
 * Creates a student account in the cohort of the given class and group, recorded as created by the
 * admin.
 */
const createStudent = async ({ fullName, email, password, classId, groupNumber }, adminId) => {
	const cohortId = await findCohort(classId, groupNumber);
	return createAccount("student", { fullName, email, password, cohortId }, adminId);
};

/** Creates a teacher account, recorded as created by the admin. */
const createTeacher = ({ fullName, email, password }, adminId) =>
	createAccount("teacher", { fullName, email, password }, adminId);

/**
 * The class of a CSV row: its id, or its name as the app shows it
 * ("2CS/ISI"). null when no class matches.
 */
const classIdOf = async (value) => {
	if (/^\d+$/.test(value)) return Number(value);
	const [name, specialty] = value.split("/").map((part) => part.trim());
	if (!name || !specialty) return null;
	const [[found]] = await Class.findByName(name, specialty);
	return found ? found.id : null;
};

/**
 * Imports students from a CSV file: fullName, email, classId (or class,
 * "2CS/ISI"), groupNumber, password (optional). All rows or none.
 */
const importStudents = (filePath, adminId) => {
	const cohorts = new Map(); // "classId/groupNumber" -> cohort id (or null)
	return importUsers({
		filePath,
		adminId,
		role: "student",
		columns: ["classId", "groupNumber"],
		validateRow: async (row, errors) => {
			if (!row.classId) errors.push("classId is required");
			if (!row.groupNumber) errors.push("groupNumber is required");
			if (!row.classId || !row.groupNumber) return undefined;
			const key = `${row.classId}#${row.groupNumber}`;
			if (!cohorts.has(key)) {
				const classId = await classIdOf(row.classId);
				const [[found]] = classId
					? await Cohort.getCohortIdByClassAndGroupNumber(classId, row.groupNumber)
					: [[undefined]];
				cohorts.set(key, found ? found.id : null);
			}
			const cohortId = cohorts.get(key);
			if (!cohortId) {
				errors.push(`no cohort ${row.groupNumber} in class ${row.classId}`);
				return undefined;
			}
			return { cohortId };
		},
	});
};

/** Imports teachers from a CSV file: fullName, email, password (optional). */
const importTeachers = (filePath, adminId) =>
	importUsers({ filePath, adminId, role: "teacher", validateRow: async () => undefined });

/**
 * Updates a student's name, email or cohort. groupNumber picks that group
 * in the student's class, or in classId when the student changes class.
 */
const updateStudent = async (id, { fullName, email, groupNumber, classId }) => {
	const [[student]] = await Student.findWithClass(id);
	if (!student) throw new ApiError("Student not found", 404);

	let { cohortId } = student;
	if (groupNumber || classId) {
		const targetClass = classId || student.classId;
		const targetGroup = groupNumber || student.groupNumber;
		if (!targetClass || !targetGroup) {
			throw new ApiError("Both classId and groupNumber are required for this student", 400);
		}
		cohortId = await findCohort(targetClass, targetGroup);
	}
	if (email && email.toLowerCase() !== student.email.toLowerCase()) {
		await assertEmailFree(email);
	}
	// fields that were not sent keep their value
	await Student.updateDetails(id, {
		fullName: fullName || student.fullName,
		email: email || student.email,
		cohortId,
	});
};

/** Deletes a student account. 404 when there is no such student. */
const removeStudent = async (id) => {
	const [result] = await Student.removeById(id);
	if (result.affectedRows === 0) throw new ApiError("Student not found", 404);
};

/** Deletes a teacher account. 404 when there is no such teacher. */
const removeTeacher = async (id) => {
	const [result] = await Teacher.removeById(id);
	if (result.affectedRows === 0) throw new ApiError("Teacher not found", 404);
};

/** Deletes every student of a class. 404 when the class has none. */
const removeStudentsOfClass = async (classId) => {
	const [result] = await Student.removeByClassId(classId);
	if (result.affectedRows === 0) {
		throw new ApiError("No students found for the given class ID", 404);
	}
};

/**
 * The admin's user directory. Teachers come with their modules; role
 * "editor" lists the editor of each module instead.
 * @param {Record<string, any>} filters  query string fields (validated by the route)
 * @returns {Promise<{ rows: object[], meta?: object }>}
 */
const directory = async ({ role, name, email }, listOptions, adminId) => {
	if (role === "editor") {
		const [rows] = await Teacher.getEditors();
		return { rows };
	}
	const { rows, meta } = await User.search({ role, name, email, createdBy: adminId }, listOptions);
	if (role === "teacher") {
		const modulesByTeacher = await Teacher.getModulesForTeachers(rows.map((u) => u.id));
		for (const user of rows) user.modules = modulesByTeacher.get(user.id);
	}
	return { rows, meta };
};

/** One account created by the admin; `role`, when given, must match. */
const getAccount = async (id, role, adminId) => {
	const user = await User.findCreatedBy(id, adminId);
	if (!user || (role && user.role !== role)) throw new ApiError("User not found", 404);
	return user;
};

module.exports = {
	createStudent,
	createTeacher,
	importStudents,
	importTeachers,
	updateStudent,
	removeStudent,
	removeTeacher,
	removeStudentsOfClass,
	directory,
	getAccount,
};
