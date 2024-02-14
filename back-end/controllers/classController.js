const asyncHandler = require("express-async-handler");
const ApiError = require("../utils/ApiError.js");
const Class = require("../models/class.model.js");

const addSpecialty = asyncHandler(async (req, res, next) => {
	const { className, specialty } = req.body;
	try {
		await new Class(className.toUpperCase(), specialty).save();
	} catch (err) {
		if (err.code === "ER_DUP_ENTRY") {
			return next(new ApiError("This class and specialty already exist", 409));
		}
		throw err; // the real cause reaches the error middleware
	}

	res.status(201).json({ message: "Specialty added successfully" });
});

const getClassById = asyncHandler(async (req, res, next) => {
	const [[data]] = await Class.fetchById(req.params.classId);
	res.status(200).json({ data });
});

const getClassAll = asyncHandler(async (req, res, next) => {
	const { className, specialty } = req.query;
	const [data] = await Class.findByName(className, specialty);
	res.status(200).json({ data });
});

const updateSpecialty = asyncHandler(async (req, res, next) => {
	const { specialty } = req.body;
	await Class.updateSpecialty(specialty, req.params.classId);
	res.status(200).json({ message: "Specialty updated successfully" });
});

const deleteSpecialty = asyncHandler(async (req, res, next) => {

	const [[document]] = await Class.findById(req.params.classId);
	if (!document) {
		return next(new ApiError(`No class for this id ${req.params.classId}`, 404));
	}
	await Class.deleteById(req.params.classId);
	res.status(204).send();
});

module.exports = {
	deleteSpecialty,
	getClassAll,
	getClassById,
	addSpecialty,
	updateSpecialty,
};
