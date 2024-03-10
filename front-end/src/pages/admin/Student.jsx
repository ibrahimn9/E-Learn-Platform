import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { FaPlus } from "react-icons/fa6";
import StudentTable from "../../components/StudentTable";
import AddAccountModal from "../../components/AddAccountModal";
import ImportCsvButton from "../../components/ImportCsvButton";
import Button from "../../components/ui/Button";
import { keys, useClasses } from "../../queries";
import admin from "../../services/admin";

/** Admin: add, import, list, edit and delete students. */
const Student = () => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const classes = useClasses().data ?? [];
  const [adding, setAdding] = useState(false);
  const refreshStudents = () => queryClient.invalidateQueries({ queryKey: keys.users.all });

  return (
    <>
      <div className="max-w-7xl mx-auto mt-10 px-4 py-8">
        <h1 className="text-3xl font-bold text-primary mb-16">{t("Students Management")}</h1>
        <div className="mx-auto max-w-xl flex items-center justify-center gap-6 mb-8">
          <Button onClick={() => setAdding(true)} className="flex items-center gap-2">
            <FaPlus aria-hidden="true" />
            {t("Add student")}
          </Button>
          <ImportCsvButton upload={admin.insertStudents} onImported={refreshStudents} />
        </div>
        <StudentTable />
      </div>
      {adding && (
        <AddAccountModal
          role="student"
          classes={classes}
          create={admin.insertOneStudent}
          onClose={() => setAdding(false)}
          onCreated={refreshStudents}
        />
      )}
    </>
  );
};

export default Student;
