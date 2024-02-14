const express = require("express");
const { validateIdParams } = require("../validators/common");
const router = express.Router();
validateIdParams(router);
const { getModulesOfTeacher } = require("../controllers/teacherController");
const { protect, allowedTo } = require("../controllers/authController");
const { requireSelf } = require("../middlewares/access");

router.use(protect, allowedTo("teacher"));

// /api/v1/teacher/:teacherId (a teacher can only list their own modules)
router.get("/:teacherId", requireSelf("teacherId"), getModulesOfTeacher);

module.exports = router;
