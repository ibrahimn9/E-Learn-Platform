const asyncHandler = require("express-async-handler");
const ApiError = require("../utils/ApiError");
const Class = require("../model/class.model");
const Teacher = require("../model/teacher.model");
const Module = require("../model/module.model");
const associationModuleTeacher = require("../model/module_teacher_association.model");
const associationCohortModule = require("../model/module_cohorte_association.model");
const associationModuleClass = require("../model/class_module_association.model");
const withTransaction = require("../utils/transaction");

/**-----------------------------------------------
 * @desc    get Module By query Option(class ,semester ,specialty)
 * @route   /api/v1/module?class= ,semester= , specialty
 * @method  GET
 * @access  Public
------------------------------------------------*/
const getModuleAll = asyncHandler(async (req, res, next) => {
  // get the editor id [teacher]
  let dataTeacher = { id: null },
    dataClass = { id: null };
  if (req.query.editor) {
    [[dataTeacher]] = await Teacher.searchByNameOrEmail(req.query.editor);
    if (!dataTeacher) {
      return next(
        new ApiError(`there is no teacher  with this name or Email`, 400)
      );
    }
  }
  if (req.query.className) {
    // get the class id
    [[dataClass]] = await Class.findByName(
      req.query.className.toLocaleUpperCase(),
      req.query.specialty
    );
    if (!dataClass) {
      return next(new ApiError(`there is no class with this name `, 400));
    }
  }
  const { name, semester } = req.query;
  const [result] = await Module.fetchAll(
    name,
    dataTeacher.id,
    dataClass.id,
    semester
  );
  let teachers;
  result.teachers = [];
  for (let i = 0; i < result.length; i++) {
    [teachers] = await Module.getTeachersFromModuleId(result[i].id);
    if (teachers.length > 0) {
      const ids = teachers.map((teacher) => teacher.idTeacher);
      result[i].teachers = ids;
    } else {
      result[i].teachers = []; // Handle case where no teachers are found
    }
  }
  res.status(200).json({ data: result });
});

/**-----------------------------------------------
 * @desc    get Module By id 
 * @route   /api/v1/module/:moduleId
 * @method  GET
 * @access  Public
------------------------------------------------*/

const getModuleById = asyncHandler(async (req, res, next) => {
  const { moduleId } = req.params;
  const [[result]] = await Module.findById(moduleId);

  let teachers;
  result.teachers = [];
  [teachers] = await Module.getTeachersFromModuleId(result.id);
  if (teachers.length > 0) {
    const ids = teachers.map((teacher) => teacher.idTeacher);
    result.teachers = ids;
  } else {
    result.teachers = []; // Handle case where no teachers are found
  }
  if (!result) {
    return next(new ApiError(`There is no result for this request`, 400));
  }
  res.status(200).json({ data: result });
});

/**-----------------------------------------------
 * @desc    create new Module
 * @route   /api/v1/module
 * @method  POST
 * @access  Admin
------------------------------------------------*/

const createModule = asyncHandler(async (req, res, next) => {
  // get the editor id [teacher]
  const [[dataTeacher]] = await Teacher.findById(req.body.editor);
  if (!dataTeacher) {
    return next(
      new ApiError(`there is no teacher  with this name or Email`, 400)
    );
  }
  const { name, description, semester } = req.body;
  const teachers = req.body.teachers || [];
  const classesIds = req.body.classes || [];

  // The module and all its associations are created together or not at all
  await withTransaction(async (conn) => {
    const newModule = new Module(name, semester, description, dataTeacher.id);
    const [{ insertId: moduleId }] = await newModule.save(conn);

    // 1- module_teacher
    for (const teacherId of teachers) {
      await new associationModuleTeacher(moduleId, teacherId).save(conn);
    }

    // 2- module_class, then 3- module_cohort for every cohort of that class
    for (const classId of classesIds) {
      await new associationModuleClass(moduleId, classId).save(conn);
      const [cohorts] = await Module.fetchCohortsByClassIdAndModuleId(
        moduleId,
        classId,
        conn
      );
      for (const { id: cohortId } of cohorts) {
        if (cohortId !== null) {
          await new associationCohortModule(cohortId, moduleId).save(conn);
        }
      }
    }
  });

  res.status(201).json({ message: "Module Created" });
});

/**-----------------------------------------------
 * @desc    delete Module
 * @route   /api/v1/cohort/:moduleId
 * @method  DELETE
 * @access  Admin
------------------------------------------------*/

const deleteModule = asyncHandler(async (req, res, next) => {
  const { moduleId } = req.params;
  const [[document]] = await Module.findById(moduleId);
  if (!document) {
    return next(new ApiError(`No Module for this id ${moduleId}`, 404));
  }
  await Module.deleteById(moduleId);
  res.status(204).send();
});

/**-----------------------------------------------
 * @desc    update Module Editor
 * @route   /api/v1/cohort/:moduleId
 * @method  PUT
 * @access  Admin
------------------------------------------------*/

const updateModule = asyncHandler(async (req, res, next) => {
  const { moduleId } = req.params;
  // get the editor id [teacher]
  let dataTeacher = { id: null };
  if (req.body.editor) {
    [[dataTeacher]] = await Teacher.findById(req.body.editor);
    if (!dataTeacher) {
      return next(
        new ApiError(`there is no teacher with this id ${req.body.editor}`, 400)
      );
    }
  }

  const { name, description, semester, teachers } = req.body;

  await withTransaction(async (conn) => {
    if (dataTeacher.id) {
      // the editor is also a teacher of the module (already linked is fine)
      try {
        await new associationModuleTeacher(moduleId, dataTeacher.id).save(conn);
      } catch (err) {
        if (err.code !== "ER_DUP_ENTRY") throw err;
      }
    }
    if (teachers) {
      // replace the teacher-module associations
      await associationModuleTeacher.deleteTeachers(moduleId, conn);
      for (const teacherId of teachers) {
        await new associationModuleTeacher(moduleId, teacherId).save(conn);
      }
    }
    await Module.updateEditor(
      name,
      description,
      semester,
      dataTeacher.id,
      moduleId,
      conn
    );
  });

  res.status(200).json({ message: "Module Updated" });
});

const getModulesWithAllData = async (req, res, next) => {
  const [modules] = await Module.getAll();
  for (let module of modules) {
    const [chapters] = await Chapter.getAllByModuleId(module.id);
    for (let chapter of chapters) {
      const [documents] = await Document.getAllDocumentsForChapter(chapter.id);
      chapter.documents = [...documents];
    }
    module.chapters = [...chapters];
  }
  return res.status(200).json(modules);
};

module.exports = {
  getModuleAll,
  getModuleById,
  createModule,
  deleteModule,
  updateModule,
  getModulesWithAllData,
};
