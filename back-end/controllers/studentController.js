const asyncHandler = require("express-async-handler");
const Module = require("../models/module.model");
const Chapter = require("../models/chapter.model");

/**-----------------------------------------------
 * @desc    get all modules of student
 * @route   /api/v1/student/:cohortId
 * @method  GET
 * @access  Student
------------------------------------------------*/

const getModulesByCohorteId = asyncHandler(async(req,res,next)=>{
    const {cohortId} = req.params;
    const [modules] = await Module.getModulesByCohorteId(cohortId);
    for(const module of modules){
        const [chapters] = await Chapter.getAllByModuleId(module.id);
        module.chapters = [...chapters];
    }
    return res.status(200).json({ data: modules });
})


/**-----------------------------------------------
 * @desc    get all modules of student
 * @route   /api/v1/student/modules/:studentId
 * @method  GET
 * @access  Student
------------------------------------------------*/
const getModulesByStudentId = asyncHandler(async(req,res,next)=>{
    const {studentId} = req.params;
    const [modules] = await Module.getModulesByStudentId(studentId);
    return res.status(200).json({ data: modules });
})

module.exports ={
    getModulesByCohorteId,
    getModulesByStudentId
}