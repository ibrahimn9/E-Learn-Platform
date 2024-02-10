const asyncHandler = require("express-async-handler");
const groupBy = require("../utils/groupBy");
const ApiError = require("../utils/ApiError");
const Module = require("../model/module.model");
const Chapter = require("../model/chapter.model");
const Document = require("../model/document.model");



/**-----------------------------------------------
 * @desc    get all modules of teacher
 * @route   /api/v1/teacher/:teacherId
 * @method  GET
 * @access  Teacher
------------------------------------------------*/

const getModulesOfTeacher = asyncHandler(async (req,res,next)=>{
    const [modules] =await Module.getModulesOfTeacher(req.params.teacherId);
    if(!modules){
          return res.status(404).json({message:'modules not found'});
      }
      // 3 queries in total, whatever the number of modules and chapters
      const [chapters] = await Chapter.getAllByModuleIds(modules.map((m) => m.id));
      const [documents] = await Document.getAllDocumentsForChapters(chapters.map((c) => c.id));
      const documentsByChapter = groupBy(documents, "idChapter");
      for (const chapter of chapters) {
          chapter.documents = documentsByChapter.get(chapter.id) || [];
      }
      const chaptersByModule = groupBy(chapters, "idModule");
      for (const module of modules) {
          module.chapters = chaptersByModule.get(module.id) || [];
      }
      return res.status(200).json(modules);
  })

module.exports ={
    getModulesOfTeacher
}