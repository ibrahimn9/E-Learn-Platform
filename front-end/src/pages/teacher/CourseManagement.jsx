import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { CourseSideBar, TeacherNav } from "../../components";
import QueryState, { EmptyState } from "../../components/ui/QueryState";
import AddItemCard from "../../components/teacher/AddItemCard";
import AddChapterModal from "../../components/teacher/AddChapterModal";
import AddDocumentModal from "../../components/teacher/AddDocumentModal";
import ChapterCard from "../../components/teacher/ChapterCard";
import teacher from "../../services/teacher";
import { keys, useTeacherModules } from "../../queries";
import useCurrentUser from "../../hooks/useCurrentUser";
import useConfirm from "../../hooks/useConfirm";
import { notifyError, notifySuccess } from "../../utils/notify";

/** Teacher: the chapters and documents of each module; the editor manages them. */
const CourseManagement = () => {
  const queryClient = useQueryClient();
  const confirm = useConfirm();
  const { user } = useCurrentUser();
  const modulesQuery = useTeacherModules(user?.id);
  const [chapterFor, setChapterFor] = useState(null); // module id
  const [documentFor, setDocumentFor] = useState(null); // chapter
  const refresh = () => queryClient.invalidateQueries({ queryKey: keys.teacherModules.all });

  const deleteChapter = async (chapter) => {
    const confirmed = await confirm({
      title: `Delete the chapter "${chapter.title}"?`,
      message: "Its documents are deleted with it.",
    });
    if (!confirmed) return;
    try {
      await teacher.deleteChapter(chapter.id);
      notifySuccess(null, "Chapter deleted");
      refresh();
    } catch (error) {
      notifyError(error, "The chapter could not be deleted.");
    }
  };

  const deleteDocument = async (doc) => {
    if (!(await confirm({ title: `Delete the document "${doc.title}"?` }))) return;
    try {
      await teacher.deleteDocument(doc.id);
      notifySuccess(null, "Document deleted");
      refresh();
    } catch (error) {
      notifyError(error, "The document could not be deleted.");
    }
  };

  return (
    <div className="relative min-h-screen pb-10 bg-[#EFF5FF] w-full overflow-hidden">
      <CourseSideBar modules={modulesQuery.data ?? []} />
      <div className="relative sm:ml-[200px] md:ml-[260px]">
        <TeacherNav />
        <main className="px-2 md:px-6">
          <QueryState
            query={modulesQuery}
            empty={
              <EmptyState
                title="You are not assigned to any module yet"
                hint="Modules are created by the administrator, who also chooses their teachers."
              />
            }
          >
            {(modules) =>
              modules.map((module) => {
                const isEditor = user?.id === module.editorId;
                return (
                  <section key={module.id} className="mt-6 mb-[100px]">
                    <h1 className="text-2xl font-bold text-primary mb-4 break-words">
                      {module.name}
                    </h1>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 ml-2">
                      {module.chapters.map((chapter) => (
                        <ChapterCard
                          key={chapter.id}
                          chapter={chapter}
                          canEdit={isEditor}
                          onAddDocument={() => setDocumentFor(chapter)}
                          onDeleteDocument={deleteDocument}
                          onDeleteChapter={() => deleteChapter(chapter)}
                        />
                      ))}
                      {isEditor && (
                        <AddItemCard
                          label="Add a chapter"
                          onClick={() => setChapterFor(module.id)}
                        />
                      )}
                      {!isEditor && !module.chapters.length && (
                        <p className="text-gray">No chapter in this module yet.</p>
                      )}
                    </div>
                  </section>
                );
              })
            }
          </QueryState>
        </main>
      </div>
      {chapterFor && (
        <AddChapterModal
          moduleId={chapterFor}
          onClose={() => setChapterFor(null)}
          onCreated={refresh}
        />
      )}
      {documentFor && (
        <AddDocumentModal
          chapter={documentFor}
          onClose={() => setDocumentFor(null)}
          onCreated={refresh}
        />
      )}
    </div>
  );
};

export default CourseManagement;
