const express = require("express");
const { validateIdParams } = require("../validators/common");
const { protect, allowedTo } = require("../controllers/authController");
const {
  deleteSpecialty,
  getClassAll,
  getClassById,
  addSpecialty,
  updateSpecialty,
} = require("../controllers/classController");
const { removeStudentsByClassId } = require("../controllers/adminController");
const {
  addSpecialtyValidator,
  updateSpecialtyValidator,
  searchClassValidator,
} = require("../validators/classValidator");

// /api/v1/classes (admins only)
const router = validateIdParams(express.Router());
router.use(protect, allowedTo("admin"));

router.route("/").get(searchClassValidator, getClassAll).post(addSpecialtyValidator, addSpecialty);
router
  .route("/:classId")
  .get(getClassById)
  .put(updateSpecialtyValidator, updateSpecialty)
  .delete(deleteSpecialty);
router.delete("/:classId/students", removeStudentsByClassId);

module.exports = router;
