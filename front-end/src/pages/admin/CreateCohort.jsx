import { useTranslation } from "react-i18next";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { FaPlus } from "react-icons/fa6";
import CohortTable from "../../components/CohortTable";
import AddCohortModal from "../../components/AddCohortModal";
import AddClassModal from "../../components/AddClassModal";
import Button from "../../components/ui/Button";
import { keys, useClasses, useUsers } from "../../queries";

/** Admin: create, list, edit and delete cohorts, and add the classes they belong to. */
const CreateCohort = () => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const teachers = useUsers("teacher").data ?? [];
  const classes = useClasses().data ?? [];
  const [adding, setAdding] = useState(false);
  const [addingClass, setAddingClass] = useState(false);

  return (
    <>
      <div className="max-w-7xl mx-auto mt-10 px-4 py-8">
        <h1 className="text-3xl font-bold text-primary mb-16">{t("Cohort Management")}</h1>
        <div className="mx-auto max-w-xl flex items-center justify-center gap-6 mb-8">
          <Button onClick={() => setAdding(true)} className="flex items-center gap-2">
            <FaPlus aria-hidden="true" />
            {t("Add cohort")}
          </Button>
          <Button
            variant="secondary"
            onClick={() => setAddingClass(true)}
            className="flex items-center gap-2"
          >
            <FaPlus aria-hidden="true" />
            {t("Add class")}
          </Button>
        </div>
        <CohortTable allTeachers={teachers} />
      </div>
      {adding && (
        <AddCohortModal
          teachers={teachers}
          classes={classes}
          onClose={() => setAdding(false)}
          onCreated={() => queryClient.invalidateQueries({ queryKey: keys.cohorts })}
        />
      )}
      {addingClass && (
        <AddClassModal
          onClose={() => setAddingClass(false)}
          onCreated={() => queryClient.invalidateQueries({ queryKey: keys.classes })}
        />
      )}
    </>
  );
};

export default CreateCohort;
