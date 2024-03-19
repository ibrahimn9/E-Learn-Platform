import { useTranslation } from "react-i18next";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import QueryState, { EmptyState } from "../../components/ui/QueryState";
import AddItemCard from "../../components/teacher/AddItemCard";
import AddResourceModal from "../../components/teacher/AddResourceModal";
import ResourceCard from "../../components/teacher/ResourceCard";
import resourceService from "../../services/resource";
import { keys, useTeacherModules } from "../../queries";
import useCurrentUser from "../../hooks/useCurrentUser";
import useConfirm from "../../hooks/useConfirm";
import { notifyError, notifySuccess } from "../../utils/notify";

/** Teacher: the external links of each module; the editor adds and removes them. */
const Resource = () => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const confirm = useConfirm();
  const { user } = useCurrentUser();
  const modulesQuery = useTeacherModules(user?.id, "resources");
  const [addingTo, setAddingTo] = useState(null); // module id
  const refresh = () => queryClient.invalidateQueries({ queryKey: keys.teacherModules.all });

  const remove = async (resource) => {
    if (!(await confirm({ title: t("Delete this resource?"), message: resource.link }))) return;
    try {
      const response = await resourceService.deleteResource(resource.id);
      notifySuccess(response.data?.message, "Resource deleted");
      refresh();
    } catch (error) {
      notifyError(error, "The resource could not be deleted.");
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
                    {module.resources.map((resource) => (
                      <ResourceCard
                        key={resource.id}
                        resource={resource}
                        canDelete={isEditor}
                        onDelete={() => remove(resource)}
                      />
                    ))}
                    {isEditor && (
                      <AddItemCard
                        label={t("Add a resource")}
                        onClick={() => setAddingTo(module.id)}
                      />
                    )}
                    {!isEditor && !module.resources.length && (
                      <p className="text-gray">{t("No resource in this module yet.")}</p>
                    )}
                  </div>
                </section>
              );
            })
          }
        </QueryState>
      </div>
      {addingTo && (
        <AddResourceModal
          moduleId={addingTo}
          onClose={() => setAddingTo(null)}
          onCreated={refresh}
        />
      )}
    </>
  );
};

export default Resource;
