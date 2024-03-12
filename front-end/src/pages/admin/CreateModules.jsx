import { useTranslation } from "react-i18next";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { FaPlus } from "react-icons/fa6";
import ModuleTable from "../../components/ModuleTable";
import AddModuleModal from "../../components/AddModuleModal";
import Button from "../../components/ui/Button";
import { keys, useClasses, useUsers } from "../../queries";

/** Admin: create, list, edit and delete modules. */
const CreateModules = () => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const teachers = useUsers("teacher").data ?? [];
  const classes = useClasses().data ?? [];
  const [adding, setAdding] = useState(false);

  const refreshModules = () => {
    queryClient.invalidateQueries({ queryKey: keys.modules });
    // the teachers' module lists changed too
    queryClient.invalidateQueries({ queryKey: keys.users.all });
  };

  return (
    <>
      <div className="max-w-7xl mx-auto mt-10 px-4 py-8">
        <h1 className="text-3xl font-bold text-primary mb-16">{t("Module Management")}</h1>
        <div className="mx-auto max-w-xl flex items-center justify-center gap-6 mb-8">
          <Button onClick={() => setAdding(true)} className="flex items-center gap-2">
            <FaPlus aria-hidden="true" />
            {t("Add module")}
          </Button>
        </div>
        <ModuleTable allTeachers={teachers} classes={classes} />
      </div>
      {adding && (
        <AddModuleModal
          teachers={teachers}
          classes={classes}
          onClose={() => setAdding(false)}
          onCreated={refreshModules}
        />
      )}
    </>
  );
};

export default CreateModules;
