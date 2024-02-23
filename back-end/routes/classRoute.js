const express = require("express");
const { audited, describe } = require("../middlewares/audit");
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

const classAudit = (action, describeIt) =>
  audited(action, { entityType: "class", label: "class", idParam: "classId", describe: describeIt });
router
  .route("/")
  .get(searchClassValidator, listClasses)
  .post(
    addSpecialtyValidator,
    audited("class.create", {
      entityType: "class",
      describe: ({ body }) => `Added the specialty ${body.className} ${body.specialty}`,
    }),
    createClass
  );
router
  .route("/:classId")
  .get(getClass)
  .put(updateSpecialtyValidator, classAudit("class.update", describe.updated("class")), updateClass)
  .delete(classAudit("class.delete", describe.deleted("class")), deleteClass);
router.delete(
  "/:classId/students",
  classAudit("class.students.delete", ({ label }) => `Deleted every student of ${label}`),
  deleteClassStudents
);

module.exports = router;
