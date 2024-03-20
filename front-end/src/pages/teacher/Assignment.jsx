import { useTranslation } from "react-i18next";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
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
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const confirm = useConfirm();
  const { user } = useCurrentUser();
  const modulesQuery = useTeacherModules(user?.id, "assignments");
  const [addingTo, setAddingTo] = useState(null); // module id
  const refresh = () => queryClient.invalidateQueries({ queryKey: keys.teacherModules.all });

  const remove = async (assignment) => {
    const confirmed = await confirm({
      title: t('Delete the assignment "{{name}}"?', { name: assignment.name }),
      message: t("The submissions of the students are deleted with it."),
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
    <>
      <div>
        <QueryState
          query={modulesQuery}
          empty={
            <EmptyState
              title={t("You are not assigned to any module yet")}
              hint={t("Modules are created by the administrator, who also chooses their teachers.")}
            />
          }
        >
          {(modules) =>
            modules.map((module) => {
              const isEditor = user?.id === module.editorId;
              return (
                <section key={module.id} className="mt-6 mb-[100px]">
                  <h1 className="text-2xl font-bold text-primary mb-4">{module.name}</h1>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 ms-2">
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
                        label={t("Create an assignment")}
                        onClick={() => setAddingTo(module.id)}
                      />
                    )}
                    {!isEditor && !module.assignments.length && (
                      <p className="text-gray">{t("No assignment in this module yet.")}</p>
                    )}
                  </div>
                </section>
              );
            })
          }
        </QueryState>
      </div>
      {addingTo && (
        <AddAssignmentModal
          moduleId={addingTo}
          onClose={() => setAddingTo(null)}
          onCreated={refresh}
        />
      )}
    </>
  );
};

export default Assignment;
