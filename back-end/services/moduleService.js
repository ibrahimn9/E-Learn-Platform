/** Modules: their editor, teachers, classes and course content tree. */
const Module = require("../models/module.model");
const Teacher = require("../models/teacher.model");
const Chapter = require("../models/chapter.model");
const Document = require("../models/document.model");
const ModuleTeacher = require("../models/moduleTeacher.model");
const ModuleCohort = require("../models/moduleCohort.model");
const ClassModule = require("../models/classModule.model");
const groupBy = require("../utils/groupBy");
const ApiError = require("../utils/ApiError");
const withTransaction = require("../utils/transaction");
const { deleteWithFiles } = require("../utils/storedFiles");
const { findClassByName } = require("./classService");
const { assertTeachers } = require("./teacherIds");

/** Adds `teachers` (their ids) to each module, in one query. */
const attachTeacherIds = async (modules) => {
	const [links] = await Module.getTeachersFromModuleIds(modules.map((m) => m.id));
	const teachersByModule = groupBy(links, "moduleId");
	for (const module of modules) {
		module.teachers = (teachersByModule.get(module.id) || []).map((link) => link.teacherId);
	}
	return modules;
};

/** Adds chapters, each with its documents, to every module: 2 queries in total. */
const attachContent = async (modules) => {
	const [chapters] = await Chapter.getAllByModuleIds(modules.map((m) => m.id));
	const [documents] = await Document.getAllDocumentsForChapters(chapters.map((c) => c.id));
	const documentsByChapter = groupBy(documents, "chapterId");
	for (const chapter of chapters) chapter.documents = documentsByChapter.get(chapter.id) || [];
	const chaptersByModule = groupBy(chapters, "moduleId");
	for (const module of modules) module.chapters = chaptersByModule.get(module.id) || [];
	return modules;
};

/** The teacher with this id. 400 when there is none. */
const findTeacher = async (id) => {
	const [[teacher]] = await Teacher.findById(id);
	if (!teacher) throw new ApiError(`there is no teacher with this id ${id}`, 400);
	return teacher;
};

/**
 * Modules filtered by class, name, editor (name or email) and semester.
 * A teacher only lists the modules they work on.
 * @param {Record<string, any>} filters  query string fields (validated by the route)
 */
const listModules = async ({ className, specialty, name, editor, semester }, listOptions, user, role) => {
	let editorId = null;
	if (editor) {
		const [[found]] = await Teacher.searchByNameOrEmail(editor);
		if (!found) throw new ApiError("there is no teacher with this name or Email", 400);
		editorId = found.id;
	}
	const classId = className ? (await findClassByName(className, specialty)).id : null;
	const { rows, meta } = await Module.search(
		{ name, semester, editorId, classId, teacherId: role === "teacher" ? user.id : null },
		listOptions
	);
	return { rows: await attachTeacherIds(rows), meta };
};

/** The module with this id and the ids of its teachers in `teachers`. 404 when there is none. */
const getModule = async (id) => {
	const [[module]] = await Module.findById(id);
	if (!module) throw new ApiError(`No module for this id ${id}`, 404);
	const [teachers] = await Module.getTeachersFromModuleId(id);
	module.teachers = teachers.map((t) => t.teacherId);
	return module;
};

/**
 * Creates a module with its teachers and classes; every cohort of those
 * classes follows it. All or nothing.
 */
const createModule = async ({ name, description, semester, editor, teachers = [], classes = [] }) => {
	const { id: editorId } = await findTeacher(editor);
	const teacherIds = await assertTeachers(teachers);
	await withTransaction(async (conn) => {
		const [{ insertId: moduleId }] = await new Module(name, semester, description, editorId).save(conn);
		for (const teacherId of teacherIds) {
			await new ModuleTeacher(moduleId, teacherId).save(conn);
		}
		for (const classId of classes) {
			await new ClassModule(moduleId, classId).save(conn);
			const [cohorts] = await Module.fetchCohortsByClassIdAndModuleId(moduleId, classId, conn);
			for (const { id: cohortId } of cohorts) {
				if (cohortId !== null) await new ModuleCohort(cohortId, moduleId).save(conn);
			}
		}
	});
};

/**
 * Updates the details, replaces the teachers when a list is sent, and
 * changes the editor. The editor is always one of the module's teachers.
 */
const updateModule = async (id, { name, description, semester, editor, teachers }) => {
	await getModule(id);
	const editorId = editor ? (await findTeacher(editor)).id : null;
	const teacherIds = teachers ? await assertTeachers(teachers) : null;
	await withTransaction(async (conn) => {
		if (teacherIds) {
			await ModuleTeacher.deleteTeachers(id, conn);
			for (const teacherId of teacherIds) {
				await new ModuleTeacher(id, teacherId).save(conn);
			}
		}
		// after the replacement above, so it cannot drop the editor
		if (editorId) {
			try {
				await new ModuleTeacher(id, editorId).save(conn);
			} catch (err) {
				if (err.code !== "ER_DUP_ENTRY") throw err;
			}
		}
		await Module.updateEditor(name, description, semester, editorId, id, conn);
	});
};

/** Chapters, documents, MOOCs and assignments go with it, files included. */
const deleteModule = async (id) => {
	await getModule(id);
	await deleteWithFiles("module", id, () => Module.deleteById(id));
};

/** The modules a teacher edits or teaches, with their chapters and documents. */
const modulesOfTeacher = async (teacherId) => {
	const [modules] = await Module.getModulesOfTeacher(teacherId);
	return attachContent(modules);
};

/** The modules a student follows through their cohort. */
const modulesOfStudent = async (studentId) => {
	const [modules] = await Module.getModulesByStudentId(studentId);
	return modules;
};

/** The modules of a cohort, with their chapters and documents. */
const modulesOfCohort = async (cohortId) => {
	const [modules] = await Module.getModulesByCohortId(cohortId);
	return attachContent(modules);
};

module.exports = {
	listModules,
	getModule,
	createModule,
	updateModule,
	deleteModule,
	modulesOfTeacher,
	modulesOfStudent,
	modulesOfCohort,
};
