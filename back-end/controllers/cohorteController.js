const asyncHandler = require("express-async-handler");
const ApiError = require("../utils/ApiError");
const cohort = require("../model/cohort.model");
const Class = require("../model/class.model");
const associationCohortTeacher = require("../model/cohorte_teacher_association.model");
const associationCohortModule = require("../model/module_cohorte_association.model");
const withTransaction = require("../utils/transaction");

/**-----------------------------------------------
 * @desc    get cohort All
 * @route   /api/v1/cohort?className ,specialty= , groupNumber = 
 * @method  GET
 * @access  Admin
------------------------------------------------*/
const getCohortAll = asyncHandler(async (req, res, next) => {
  let dataClass = { id: null };
  let { specialty, className } = req.query;
  // get the classId
  if (className) {
    [[dataClass]] = await Class.findByName(className, specialty);
    if (!dataClass) {
      return next(new ApiError(`there is no class with this name `, 400));
    }
  }
  let { groupNumber } = req.query;
  const [result] = await cohort.fetchAll(
    dataClass.id,
    groupNumber,
    req.user.id
  );
  // Assuming result is an array of items you want to process asynchronously
  const updatedResult = [];
  for (const item of result) {
    const [teachers] = await cohort.getTeachersFromCohortId(item.id);
    if (teachers.length > 0) {
      const ids = teachers.map((teacher) => teacher.idTeacher);
      item.teachers = ids;
    } else {
      item.teachers = []; // Handle case where no teachers are found
    }
    updatedResult.push(item);
  }

  res.status(200).json({ data: result });
});

/**-----------------------------------------------
 * @desc    get cohort By Id
 * @route   /api/v1/cohort/:cohortId
 * @method  GET
 * @access  Admin
------------------------------------------------*/

const getCohortById = asyncHandler(async (req, res, next) => {
  const { cohortId } = req.params;
  const [[result]] = await cohort.findById(cohortId, req.user.id);
  if (!result) {
    return next(new ApiError(`There is no result `, 400));
  }
  const [teachers] = await cohort.getTeachersFromCohortId(cohortId);
  if (teachers.length > 0) {
    const ids = teachers.map((teacher) => teacher.idTeacher);
    result.teachers = ids;
  } else {
    result.teachers = []; // Handle case where no teachers are found
  }
  res.status(200).json({ data: result });
});

/**-----------------------------------------------
 * @desc    create new Cohort
 * @route   /api/v1/cohort
 * @method  POST
 * @access  Admin
------------------------------------------------*/

const createCohort = asyncHandler(async (req, res, next) => {
  // get the classId
  const [[dataClass]] = await Class.findByName(
    req.body.className.toUpperCase(),
    req.body.specialty
  );
  if (!dataClass) {
    return next(new ApiError(`there is no class with this name `, 400));
  }
  const { groupNumber } = req.body;
  const teachers = req.body.teachers || [];
  // The cohort, its teacher links and its module links are created together
  try {
    await withTransaction(async (conn) => {
      const newCohort = new cohort(groupNumber, dataClass.id, req.user.id);
      const [{ insertId: cohortId }] = await newCohort.save(conn);
      for (const teacherId of teachers) {
        await new associationCohortTeacher(teacherId, cohortId).save(conn);
      }
      // the cohort follows every module already taught to its class
      const [modules] = await cohort.fetchModulesWithinClass(dataClass.id, conn);
      for (const { idModule } of modules) {
        await new associationCohortModule(cohortId, idModule).save(conn);
      }
    });
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY" && /uq_cohorts_class_group/.test(err.message)) {
      return next(
        new ApiError(
          "A cohort with this group number already exists in this class",
          409
        )
      );
    }
    throw err;
  }

  res.status(201).json({ message: "Cohort Created" });
});

/**-----------------------------------------------
 * @desc    deleteCohort
 * @route   /api/v1/cohort/:cohortId
 * @method  DELETE
 * @access  Admin
------------------------------------------------*/

const deleteCohort = asyncHandler(async (req, res, next) => {
  const { cohortId } = req.params;
  // delete By Id Cohort All The Association behind this cohort cause the foreign key constraint
  try {
    await associationCohortTeacher.deleteByIdCohort(cohortId);
    // delete cohort from cohorts table
    await cohort.deleteById(cohortId);
  } catch (error) {
    return next(error);
  }
  res.status(204).send();
});

const editCohort = asyncHandler(async (req, res, next) => {
  const { cohortId } = req.params;
  const { groupNumber, teachers } = req.body;

  if (!cohortId || !teachers || !groupNumber) {
    return next(
      new ApiError("cohortId or teachers or groupNumber not found", 400)
    );
  }

  // Replace the teacher links and the group number in one transaction
  await withTransaction(async (conn) => {
    await associationCohortTeacher.deleteByIdCohort(cohortId, conn);
    for (const teacherId of teachers) {
      await new associationCohortTeacher(teacherId, cohortId).save(conn);
    }
    await cohort.updateGroupNumber(cohortId, groupNumber, conn);
  });

  return res.status(200).json({ message: "cohort edited successfully" });
});

module.exports = { createCohort, deleteCohort, getCohortAll, getCohortById, editCohort };

