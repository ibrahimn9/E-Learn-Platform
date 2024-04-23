/** Cohorts (one group of a class) and the teachers assigned to them. */
const Cohort = require("../models/cohort.model");
const CohortTeacher = require("../models/cohortTeacher.model");
const ModuleCohort = require("../models/moduleCohort.model");
const groupBy = require("../utils/groupBy");
const ApiError = require("../utils/ApiError");
const withTransaction = require("../utils/transaction");
const { findClassByName } = require("./classService");
const { assertTeachers } = require("./teacherIds");

/** Turns the unique (class, group) violation into a 409. */
const rethrowDuplicateGroup = (err) => {
	if (err.code === "ER_DUP_ENTRY" && /uq_cohorts_class_group/.test(err.message)) {
		throw new ApiError("A cohort with this group number already exists in this class", 409);
	}
	throw err;
};

/**
 * Cohorts created by the admin, each with the ids of its teachers.
 * @param {Record<string, any>} filters  query string fields (validated by the route)
 */
const listCohorts = async ({ className, specialty, groupNumber }, adminId) => {
	const classId = className ? (await findClassByName(className, specialty)).id : null;
	const [cohorts] = await Cohort.fetchAll(classId, groupNumber, adminId);
	const [links] = await Cohort.getTeachersFromCohortIds(cohorts.map((c) => c.id));
	const teachersByCohort = groupBy(links, "cohortId");
	for (const cohort of cohorts) {
		cohort.teachers = (teachersByCohort.get(cohort.id) || []).map((link) => link.teacherId);
	}
	return cohorts;
};

/** A cohort of the admin with the ids of its teachers in `teachers`. 404 when there is none. */
const getCohort = async (id, adminId) => {
	const [[cohort]] = await Cohort.findById(id, adminId);
	if (!cohort) throw new ApiError("Cohort not found", 404);
	const [teachers] = await Cohort.getTeachersFromCohortId(id);
	cohort.teachers = teachers.map((t) => t.teacherId);
	return cohort;
};

/**
 * Creates a cohort with its teachers. The cohort also follows every
 * module already taught to its class. All or nothing.
 */
const createCohort = async ({ className, specialty, groupNumber, teachers = [] }, adminId) => {
	const { id: classId } = await findClassByName(className, specialty);
	const teacherIds = await assertTeachers(teachers);
	try {
		await withTransaction(async (conn) => {
			const [{ insertId: cohortId }] = await new Cohort(groupNumber, classId, adminId).save(conn);
			for (const teacherId of teacherIds) {
				await new CohortTeacher(teacherId, cohortId).save(conn);
			}
			const [modules] = await Cohort.fetchModulesWithinClass(classId, conn);
			for (const { moduleId } of modules) {
				await new ModuleCohort(cohortId, moduleId).save(conn);
			}
		});
	} catch (err) {
		rethrowDuplicateGroup(err);
	}
};

/** Replaces the teachers and the group number together. */
const updateCohort = async (id, { groupNumber, teachers = [] }) => {
	const [[cohort]] = await Cohort.findWithId(id);
	if (!cohort) throw new ApiError("Cohort not found", 404);
	const teacherIds = await assertTeachers(teachers);
	await withTransaction(async (conn) => {
		await CohortTeacher.deleteByIdCohort(id, conn);
		for (const teacherId of teacherIds) {
			await new CohortTeacher(teacherId, id).save(conn);
		}
		await Cohort.updateGroupNumber(id, groupNumber, conn);
	}).catch(rethrowDuplicateGroup);
};

/**
 * One statement: the teacher and module links cascade, and the students
 * stay, without a cohort (ON DELETE SET NULL).
 */
const deleteCohort = async (id) => {
	const [result] = await Cohort.deleteById(id);
	if (result.affectedRows === 0) throw new ApiError("Cohort not found", 404);
};

module.exports = { listCohorts, getCohort, createCohort, updateCohort, deleteCohort };
