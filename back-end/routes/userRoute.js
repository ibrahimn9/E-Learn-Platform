const express = require("express");
const { validateIdParams } = require("../validators/common");
const { searchUserValidator } = require("../validators/userValidator");
const router = express.Router();
validateIdParams(router);

const { getUserAll, getUserById } = require("../controllers/userController");

const authServices = require("../controllers/authController");
// This route is Authorized For Admin
router.use(authServices.protect, authServices.allowedTo("admin"));

router.route("/").get(searchUserValidator, getUserAll);
router.route("/:userId").get(getUserById);


module.exports = router;
