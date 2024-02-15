const express = require("express");
const { validateIdParams } = require("../validators/common");
const { protect, allowedTo } = require("../middlewares/auth");
const {
  listClasses,
  getClass,
  createClass,
  updateClass,
  deleteClass,
  deleteClassStudents,
} = require("../controllers/classController");
const {
  addSpecialtyValidator,
  updateSpecialtyValidator,
  searchClassValidator,
} = require("../validators/classValidator");

// /api/v1/classes (admins only)
const router = validateIdParams(express.Router());
router.use(protect, allowedTo("admin"));

router.route("/").get(searchClassValidator, listClasses).post(addSpecialtyValidator, createClass);
router
  .route("/:classId")
  .get(getClass)
  .put(updateSpecialtyValidator, updateClass)
  .delete(deleteClass);
router.delete("/:classId/students", deleteClassStudents);

module.exports = router;
