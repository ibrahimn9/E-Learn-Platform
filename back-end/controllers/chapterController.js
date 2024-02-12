const Chapter = require('../model/chapter.model.js');
const groupBy = require("../utils/groupBy");
const Document = require("../model/document.model.js");

const ApiError = require("../utils/ApiError.js");
const asyncHandler = require("express-async-handler");
const { deleteWithFiles } = require("../utils/storedFiles");

/**-----------------------------------------------
 * @desc    insert new chapter
 * @route   /api/v1/teacher/chapter/insert-new-chapter/:moduleId
 * @method  POST
 * @access  Teacher
------------------------------------------------*/

const createChapter =asyncHandler(async (req,res,next)=>{
    const {title,description,} = req.body;
    const {moduleId} =req.params;
    const chapter = new Chapter(title,description,moduleId);
    await chapter.save();
    return res.status(201).json({message: 'Chapter created successfully'});
});

/**-----------------------------------------------
 * @desc    get all chapters
 * @route   /api/v1/teacher/chapter/:moduleId
 * @method  GET
 * @access  Teacher
------------------------------------------------*/

const getAllChapters = asyncHandler(async(req,res,next)=>{
    const {moduleId} =req.params;
    const [chapters] = await Chapter.getAllByModuleId(moduleId);
    if(!chapters){
        return res.status(404).json({message:'chapters not found'});
    }
    const [documents] = await Document.getAllDocumentsForChapters(chapters.map((c) => c.id));
    const byChapter = groupBy(documents, "idChapter");
    for (const chapter of chapters) {
        chapter.documents = byChapter.get(chapter.id) || [];
    }
    return res.status(200).json(chapters); 
})

const deleteChapter = asyncHandler(async (req,res,next)=>{
    const {chapterId} = req.params;
    // its documents are deleted by the FK cascade; remove their files too
    await deleteWithFiles("chapter", chapterId, () => Chapter.deleteById(chapterId));
    res.status(204).send();
})

module.exports = {
    createChapter,
    getAllChapters,
    deleteChapter
}