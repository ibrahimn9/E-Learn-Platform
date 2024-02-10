const asyncHandler = require("express-async-handler");
const ApiError = require("../utils/ApiError");
const cohort = require("../model/cohort.model");
const Teacher = require("../model/teacher.model");
const Student = require("../model/student.model");
const Admin = require("../model/admin.model")

/**-----------------------------------------------
 * @desc    get USER ALL
 * @route   /api/v1/users?name ,email= ,role=  
 * @method  GET
 * @access  Admin
------------------------------------------------*/
const getUserAll = asyncHandler(async (req, res, next) => {
  let users;
  const role = req.query.role;
  const { name, email } = req.query;
  if (role === "student") {
    [users] = await Student.findByNameOrEmail(name, email, req.user.id);
  }
  // Search for teacher
  else if (role === "teacher") {
    [users] = await Teacher.findByNameOrEmail(name, email, req.user.id);
    const modulesByTeacher = await Teacher.getModulesForTeachers(users.map((u) => u.id));
    for (const user of users) {
      user.modules = modulesByTeacher.get(user.id);
    }
  }else if (role === "editor") {
    const [data] = await Teacher.getEditors();
    return res.status(200).json(data);
  } else {
    const [usersStudent] = await Student.findByNameOrEmail(
      name,
      email,
      req.user.id
    );
    usersStudent.map((value) => {
      value["role"] = "student";
    });
    const [usersTeacher] = await Teacher.findByNameOrEmail(
      name,
      email,
      req.user.id
    );
    usersTeacher.map((value) => {
      value["role"] = "teacher";
    });
    users = [...usersStudent, ...usersTeacher];
  }

  // An empty search is not an error: answer with an empty list
  res.status(200).json({ data: users });
});

/**-----------------------------------------------
 * @desc    get user By Id
 * @route   /api/v1/users/:userId? role= 
 * @method  GET
 * @access  Admin
------------------------------------------------*/

const getUserById = asyncHandler(async (req, res, next) => {
  let role = req.query.role;
  if (!role) {
    return next(new ApiError(`must specified Role`, 400));
  }
  let user;
  if (role === "student") {
    [[user]] = await Student.findByIdWithinAdmin(
      req.params.userId,
      req.user.id
    );
  }
  // Search for teacher
  else {
    [[user]] = await Teacher.findByIdWithinAdmin(
      req.params.userId,
      req.user.id
    );
  }
  if (!user)
    return next(new ApiError("User not found", 404));
  res.status(200).json({ data: user, role });
});

const getEditors = asyncHandler(async (req, res, next) => {
  try {
    const [editors] = await Teacher.getEditors();
    if (!editors || editors.length === 0) {
      return next(new ApiError("No editors found", 404));
    }
    return res.status(200).json(editors);
  } catch (error) {
    return next(new ApiError("Internal Server Error", 500));
  }
});

module.exports = { getUserAll, getUserById, getEditors };
