import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { TeacherSideBar, TeacherNav } from "../../components";
import QueryState, { EmptyState } from "../../components/ui/QueryState";
import AddItemCard from "../../components/teacher/AddItemCard";
import AddMoocModal from "../../components/teacher/AddMoocModal";
import MoocCard from "../../components/teacher/MoocCard";
import moocService from "../../services/mooc";
import { keys, useTeacherModules } from "../../queries";
import useCurrentUser from "../../hooks/useCurrentUser";
import useConfirm from "../../hooks/useConfirm";
import { notifyError, notifySuccess } from "../../utils/notify";

/** How often the page checks on videos that are still processing. */
const PROCESSING_POLL_MS = 5000;

const isProcessing = (modules = []) =>
  modules.some((module) => (module.moocs ?? []).some((video) => video.status === "processing"));

/** Teacher: the videos of each module; the editor uploads and deletes them. */
const MoocManagement = () => {
  const queryClient = useQueryClient();
  const confirm = useConfirm();
  const { user } = useCurrentUser();
  // videos are transcoded in the background: refresh until none is processing
  const modulesQuery = useTeacherModules(user?.id, "moocs", {
    refetchInterval: (query) => (isProcessing(query.state.data) ? PROCESSING_POLL_MS : false),
  });
  const [addingTo, setAddingTo] = useState(null); // module id
  const refresh = () => queryClient.invalidateQueries({ queryKey: keys.teacherModules.all });

  const remove = async (mooc) => {
    if (!(await confirm({ title: `Delete the video "${mooc.title}"?` }))) return;
    try {
      const response = await moocService.deleteMooc(mooc.id);
      notifySuccess(response.data?.message, "Video deleted");
      refresh();
    } catch (error) {
      notifyError(error, "The video could not be deleted.");
    }
  };

  return (
    <div className="relative min-h-screen pb-10 bg-[#EFF5FF] w-full overflow-hidden">
      <TeacherSideBar />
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
                    <h1 className="text-2xl font-bold text-primary mb-4">{module.name}</h1>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 ml-2">
                      {module.moocs.map((mooc) => (
                        <MoocCard
                          key={mooc.id}
                          mooc={mooc}
                          canDelete={isEditor}
                          onDelete={() => remove(mooc)}
                        />
                      ))}
                      {isEditor && (
                        <AddItemCard label="Add a video" onClick={() => setAddingTo(module.id)} />
                      )}
                      {!isEditor && !module.moocs.length && (
                        <p className="text-gray">No video in this module yet.</p>
                      )}
                    </div>
                  </section>
                );
              })
            }
          </QueryState>
        </main>
      </div>
      {addingTo && (
        <AddMoocModal moduleId={addingTo} onClose={() => setAddingTo(null)} onCreated={refresh} />
      )}
    </div>
  );
};

export default MoocManagement;
