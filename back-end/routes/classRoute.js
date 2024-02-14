const express = require("express");
const { validateIdParams } = require("../validators/common");
const router = express.Router();
validateIdParams(router);

const {
	deleteSpecialty,
	getClassAll,
	getClassById,
	addSpecialty,
	updateSpecialty,
} = require("../controllers/classController");
const {
	addSpecialtyValidator,
	updateSpecialtyValidator,
	searchClassValidator,
} = require("../validators/classValidator");

const authServices = require("../controllers/authController");
// This route is Authorized For Admin
router.use(authServices.protect, authServices.allowedTo("admin"));

router.route("/").post(addSpecialtyValidator, addSpecialty).get(searchClassValidator, getClassAll);
router
	.route("/:classId")
	.get(getClassById)
	.delete(deleteSpecialty)
	.put(updateSpecialtyValidator, updateSpecialty);

module.exports = router;
