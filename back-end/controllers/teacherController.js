const asyncHandler = require("express-async-handler");
const groupBy = require("../utils/groupBy");
const Module = require("../models/module.model");
const Chapter = require("../models/chapter.model");
const Document = require("../models/document.model");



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
      const documentsByChapter = groupBy(documents, "chapterId");
      for (const chapter of chapters) {
          chapter.documents = documentsByChapter.get(chapter.id) || [];
      }
      const chaptersByModule = groupBy(chapters, "moduleId");
      for (const module of modules) {
          module.chapters = chaptersByModule.get(module.id) || [];
      }
      return res.status(200).json({ data: modules });
  })

module.exports ={
    getModulesOfTeacher
}