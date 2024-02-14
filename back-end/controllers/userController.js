const asyncHandler = require("express-async-handler");
const User = require("../models/user.model");
const { listOptions } = require("../utils/listQuery");
const ApiError = require("../utils/ApiError");
const Teacher = require("../models/teacher.model");
const Student = require("../models/student.model");

/**-----------------------------------------------
 * @desc    get USER ALL
 * @route   /api/v1/users?name ,email= ,role=  
 * @method  GET
 * @access  Admin
------------------------------------------------*/
const getUserAll = asyncHandler(async (req, res) => {
  const { role, name, email } = req.query;
  // editors are the teachers that can be picked as a module editor
  if (role === "editor") {
    const [data] = await Teacher.getEditors();
    return res.status(200).json({ data });
  }
  const { rows, meta } = await User.search(
    { role, name, email, adminCreator: req.user.id },
    listOptions(req.query, User.SORT_SPEC)
  );
  if (role === "teacher") {
    const modulesByTeacher = await Teacher.getModulesForTeachers(rows.map((u) => u.id));
    for (const user of rows) {
      user.modules = modulesByTeacher.get(user.id);
    }
  }
  // An empty search is not an error: answer with an empty list
  res.status(200).json({ data: rows, meta });
});

/**-----------------------------------------------
 * @desc    get user By Id
 * @route   /api/v1/users/:userId? role= 
 * @method  GET
 * @access  Admin
------------------------------------------------*/

const getUserById = asyncHandler(async (req, res, next) => {
  const role = req.query.role;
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
  const [editors] = await Teacher.getEditors();
  res.status(200).json({ data: editors });
});

module.exports = { getUserAll, getUserById, getEditors };
