const asyncHandler = require("express-async-handler");
const cohortService = require("../services/cohortService");
const moduleService = require("../services/moduleService");

/**
 * @desc    The admin's cohorts, filtered by class and group number
 * @route   GET /api/v1/cohorts?className=&specialty=&groupNumber=
 * @access  admin
 */
const listCohorts = asyncHandler(async (req, res) => {
	res.status(200).json({ data: await cohortService.listCohorts(req.query, req.user.id) });
});

/**
 * @route   GET /api/v1/cohorts/:cohortId
 * @access  admin
 */
const getCohort = asyncHandler(async (req, res) => {
	res.status(200).json({ data: await cohortService.getCohort(req.params.cohortId, req.user.id) });
});

/**
 * @desc    Create a cohort with its teachers
 * @route   POST /api/v1/cohorts
 * @access  admin
 */
const createCohort = asyncHandler(async (req, res) => {
	await cohortService.createCohort(req.body, req.user.id);
	res.status(201).json({ message: "Cohort created successfully" });
});

/**
 * @desc    Change the group number and the teachers
 * @route   PUT /api/v1/cohorts/:cohortId
 * @access  admin
 */
const updateCohort = asyncHandler(async (req, res) => {
	await cohortService.updateCohort(req.params.cohortId, req.body);
	res.status(200).json({ message: "Cohort updated successfully" });
});

/**
 * @route   DELETE /api/v1/cohorts/:cohortId
 * @access  admin
 */
const deleteCohort = asyncHandler(async (req, res) => {
	await cohortService.deleteCohort(req.params.cohortId);
	res.status(204).send();
});

/**
 * @desc    The modules of a cohort, with chapters and documents
 * @route   GET /api/v1/cohorts/:cohortId/modules
 * @access  admin, a student of the cohort
 */
const listCohortModules = asyncHandler(async (req, res) => {
	res.status(200).json({ data: await moduleService.modulesOfCohort(req.params.cohortId) });
});

module.exports = { listCohorts, getCohort, createCohort, updateCohort, deleteCohort, listCohortModules };
