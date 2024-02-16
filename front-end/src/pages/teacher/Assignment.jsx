import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { TeacherSideBar, TeacherNav } from "../../components";
import QueryState, { EmptyState } from "../../components/ui/QueryState";
import AddItemCard from "../../components/teacher/AddItemCard";
import AddAssignmentModal from "../../components/teacher/AddAssignmentModal";
import AssignmentCard from "../../components/teacher/AssignmentCard";
import assignmentService from "../../services/assignment";
import { keys, useTeacherModules } from "../../queries";
import useCurrentUser from "../../hooks/useCurrentUser";
import useConfirm from "../../hooks/useConfirm";
import { notifyError, notifySuccess } from "../../utils/notify";

/** Teacher: the assignments of each module; the editor creates and deletes them. */
const Assignment = () => {
  const queryClient = useQueryClient();
  const confirm = useConfirm();
  const { user } = useCurrentUser();
  const modulesQuery = useTeacherModules(user?.id, "assignments");
  const [addingTo, setAddingTo] = useState(null); // module id
  const refresh = () => queryClient.invalidateQueries({ queryKey: keys.teacherModules.all });

  const remove = async (assignment) => {
    const confirmed = await confirm({
      title: `Delete the assignment "${assignment.name}"?`,
      message: "The submissions of the students are deleted with it.",
    });
    if (!confirmed) return;
    try {
      const response = await assignmentService.remove(assignment.id);
      notifySuccess(response.data?.message, "Assignment deleted");
      refresh();
    } catch (error) {
      notifyError(error, "The assignment could not be deleted.");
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
                      {module.assignments.map((assignment) => (
                        <AssignmentCard
                          key={assignment.id}
                          assignment={assignment}
                          canDelete={isEditor}
                          onDelete={() => remove(assignment)}
                        />
                      ))}
                      {isEditor && (
                        <AddItemCard
                          label="Create an assignment"
                          onClick={() => setAddingTo(module.id)}
                        />
                      )}
                      {!isEditor && !module.assignments.length && (
                        <p className="text-gray">No assignment in this module yet.</p>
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
        <AddAssignmentModal
          moduleId={addingTo}
          onClose={() => setAddingTo(null)}
          onCreated={refresh}
        />
      )}
    </div>
  );
};

export default Assignment;
