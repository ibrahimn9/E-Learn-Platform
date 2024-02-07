const Student = require("../model/student.model");
const Teacher = require("../model/teacher.model");
const Cohorte = require("../model/cohort.model");
const ApiError = require("../utils/ApiError.js");
const asyncHandler = require("express-async-handler");
const { sendInvitation, unusablePassword } = require("../utils/invite.js");
const { importUsers } = require("../utils/csvImport.js");

/**-----------------------------------------------
 * @desc    insert new students from a CSV file
 *          columns: fullName, email, idClass, groupeNumber, password (optional)
 * @route   /api/v1/admin/insert-new-students
 * @method  POST
 * @access  Admin
------------------------------------------------*/
const uploadStudents = asyncHandler(async (req, res) => {
  const cohorts = new Map(); // "idClass/groupeNumber" -> cohort id (or null)
  const report = await importUsers({
    filePath: req.file.path,
    adminId: req.user.id,
    label: "student",
    columns: ["idClass", "groupeNumber"],
    validateRow: async (row, errors) => {
      if (!row.idClass) errors.push("idClass is required");
      if (!row.groupeNumber) errors.push("groupeNumber is required");
      if (!row.idClass || !row.groupeNumber) return undefined;
      const key = `${row.idClass}/${row.groupeNumber}`;
      if (!cohorts.has(key)) {
        const [found] = await Cohorte.getCohortIdByClassAndGroupNumber(
          row.idClass,
          row.groupeNumber
        );
        cohorts.set(key, found.length ? found[0].id : null);
      }
      const idCohorte = cohorts.get(key);
      if (!idCohorte) {
        errors.push(`no cohort ${row.groupeNumber} in class ${row.idClass}`);
        return undefined;
      }
      return { idCohorte };
    },
    insert: (conn, account) => Student.insertHashed(account, conn),
  });
  res.status(201).json(report);
});

/**-----------------------------------------------
 * @desc    insert new teachers from a CSV file
 *          columns: fullName, email, password (optional)
 * @route   /api/v1/admin/insert-new-teachers
 * @method  POST
 * @access  Admin
------------------------------------------------*/
const uploadTeachers = asyncHandler(async (req, res) => {
  const report = await importUsers({
    filePath: req.file.path,
    adminId: req.user.id,
    label: "teacher",
    validateRow: async () => undefined,
    insert: (conn, account) => Teacher.insertHashed(account, conn),
  });
  res.status(201).json(report);
});

/**-----------------------------------------------
 * @desc    delete student by id
 * @route   /api/v1/admin/delete-student/:id
 * @method  DELETE
 * @access  Admin
------------------------------------------------*/
const removeStudentById = asyncHandler(async (req, res, next) => {
  const studentId = req.params.id; // Assuming the ID is passed in the request parameters

  try {
    // Call the static method to remove the student
    const [result] = await Student.removeById(studentId);

    // Check if any rows were affected by the deletion
    if (result.affectedRows > 0) {
      // Student successfully removed
      return res.status(200).json({ message: "Student removed successfully" });
    } else {
      // No student found with the given ID
      return next(new ApiError("Student not found", 404));
    }
  } catch (error) {
    // Handle any errors that occur during the deletion process
    console.error("Error removing student:", error);
    return next(new ApiError("An internal server error occurred", 500));
  }
});

/**-----------------------------------------------
 * @desc    delete teacher by id
 * @route   /api/v1/admin/delete-teacher/:id
 * @method  DELETE
 * @access  Admin
------------------------------------------------*/
const removeTeacherById = asyncHandler(async (req, res, next) => {
  const teacherId = req.params.id; // Assuming the ID is passed in the request parameters

  try {
    // Call the static method to remove the student
    const [result] = await Teacher.removeById(teacherId);

    // Check if any rows were affected by the deletion
    if (result.affectedRows > 0) {
      // Student successfully removed
      return res.status(200).json({ message: "Teacher removed successfully" });
    } else {
      // No student found with the given ID
      return next(new ApiError("Student not found", 404));
    }
  } catch (error) {
    // Handle any errors that occur during the deletion process
    console.error("Error removing student:", error);
    return next(new ApiError("An internal server error occurred", 500));
  }
});

/**-----------------------------------------------
 * @desc    delete students by classId
 * @route   /api/v1/admin/delete-students/:id
 * @method  DELETE
 * @access  Admin
------------------------------------------------*/
const removeStudentsByClassId = asyncHandler(async (req, res, next) => {
  const classId = req.params.id; // Assuming the class ID is passed in the request parameters

  try {
    // Call the static method to remove students by classId
    const [result] = await Student.removeByClassId(classId);

    // Check if any rows were affected by the deletion
    if (result.affectedRows > 0) {
      // Students successfully removed
      return res.status(200).json({ message: "Students removed successfully" });
    } else {
      // No students found for the given class ID
      return next(
        new ApiError("No students found for the given class ID", 404)
      );
    }
  } catch (error) {
    // Handle any errors that occur during the deletion process
    console.error("Error removing students by class ID:", error);
    return next(new ApiError("An internal server error occurred", 500));
  }
});

/**-----------------------------------------------
 * @desc    insert one student
 * @route   /api/v1/admin/insert-new-student
 * @method  POST
 * @access  Admin
------------------------------------------------*/
const uploadStudent = asyncHandler(async (req, res, next) => {
  try {
    // Check if data is provided in the request body
    if (!req.body) {
      return next(new ApiError("No student data provided", 400));
    }

    // Extract student data from the request body
    const { fullName, email, password, idClass, groupeNumber } = req.body;

    // Check if all required fields are provided (password is optional)
    if (!fullName || !email || !idClass || !groupeNumber) {
      return next(new ApiError("Missing required fields", 400));
    }

    // Get cohort ID by class and group number
    const [rows, fields] = await Cohorte.getCohortIdByClassAndGroupNumber(
      idClass,
      groupeNumber
    );

    // Check if cohort ID is found
    if (!rows || !rows.length) {
      return next(
        new ApiError(
          "Cohort not found for the given class and group number",
          404
        )
      );
    }

    // Create a new Student object
    const student = new Student(
      fullName,
      email,
      password || unusablePassword(),
      req.user.id, // Assuming req.user.id contains the admin user's ID
      rows[0].id // Using the first row's cohort ID
    );

    // Save the student to the database
    const [inserted] = await student.save();

    // Without a password, the student chooses one through an emailed link
    if (!password) {
      await sendInvitation({ id: inserted.insertId, fullName, email }, "student");
    }

    res.status(201).json({
      message: password
        ? "Student inserted successfully"
        : "Student inserted, an invitation email was sent",
    });
  } catch (error) {
    console.error("Error inserting student:", error);
    return next(new ApiError("Internal server error", 500));
  }
});
/**-----------------------------------------------
 * @desc    insert one teacher
 * @route   /api/v1/admin/insert-new-teacher
 * @method  POST
 * @access  Admin
------------------------------------------------*/
const uploadTeacher = asyncHandler(async (req, res, next) => {
  console.log("hi");
  try {
    // Check if data is provided in the request body
    if (!req.body) {
      return next(new ApiError("No teacher data provided", 400));
    }

    // Extract teacher data from the request body
    const { fullName, email, password } = req.body;

    // Check if all required fields are provided (password is optional)
    if (!fullName || !email) {
      return next(new ApiError("Missing required fields", 400));
    }

    const data = await Teacher.findByEmail(email);
    const exist = await data[0][0];
    if (exist) {
      return next(new ApiError("Teacher already exists", 401));
    }

    // Create a new Teacher object
    const teacher = new Teacher(
      fullName,
      email,
      password || unusablePassword(),
      req.user.id // Assuming req.user.id contains the admin user's ID
    );

    // Save the teacher to the database
    const [inserted] = await teacher.save();

    // Without a password, the teacher chooses one through an emailed link
    if (!password) {
      await sendInvitation({ id: inserted.insertId, fullName, email }, "teacher");
    }

    res.status(201).json({
      message: password
        ? "Teacher inserted successfully"
        : "Teacher inserted, an invitation email was sent",
    });
  } catch (err) {
    console.error("Error inserting teacher:", err);
    return next("Internal Server Error", 500);
  }
}); 

/**-----------------------------------------------
 * @desc    all modules of a teacher (member or editor)
 * @route   /api/v1/admin/teacher-modules?id=
 * @method  GET
 * @access  Admin
------------------------------------------------*/
const getTeacherWithModules = asyncHandler(async (req, res, next) => {
  const teacherId = Number(req.query.id);
  if (!Number.isInteger(teacherId) || teacherId < 1) {
    return next(new ApiError("A valid teacher id is required", 400));
  }
  const [[teacher]] = await Teacher.findById(teacherId);
  if (!teacher) {
    return next(new ApiError("Teacher not found", 404));
  }
  const modules = await Teacher.getTeacherWithModules(teacherId);
  return res.status(200).json({ modules });
});

/**-----------------------------------------------
 * @desc    update a student's name, email or cohort
 *          groupeNumber picks that group in the student's class,
 *          or in idClass when the student moves to another class
 * @route   /api/v1/admin/update-student/:id
 * @method  PUT
 * @access  Admin
------------------------------------------------*/
const updateStudent = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  const { fullName, email, groupeNumber, idClass } = req.body;

  const [[student]] = await Student.findWithClass(id);
  if (!student) {
    return next(new ApiError("Student not found", 404));
  }

  let { idCohorte } = student;
  if (groupeNumber || idClass) {
    const targetClass = idClass || student.idClass;
    const targetGroup = groupeNumber || student.groupeNumber;
    if (!targetClass || !targetGroup) {
      return next(
        new ApiError("Both idClass and groupeNumber are required for this student", 400)
      );
    }
    const [[cohort]] = await Cohorte.getCohortIdByClassAndGroupNumber(
      targetClass,
      targetGroup
    );
    if (!cohort) {
      return next(
        new ApiError(`There is no group ${targetGroup} in class ${targetClass}`, 404)
      );
    }
    idCohorte = cohort.id;
  }

  // Keep the current values for fields that were not sent
  await Student.updateStudentDetails(
    fullName || student.fullName,
    email || student.email,
    idCohorte,
    id
  );

  res.status(200).json({ message: "Student updated successfully" });
});


module.exports ={
    uploadStudents,
    uploadTeachers,
    removeStudentById,
    removeTeacherById,
    removeStudentsByClassId,
    uploadStudent,
    uploadTeacher,
    getTeacherWithModules,
    updateStudent
}