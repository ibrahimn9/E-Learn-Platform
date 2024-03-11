import { useTranslation } from "react-i18next";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { FaPlus } from "react-icons/fa6";
import TeacherTable from "../../components/TeacherTable";
import AddAccountModal from "../../components/AddAccountModal";
import ImportCsvButton from "../../components/ImportCsvButton";
import Button from "../../components/ui/Button";
import { keys } from "../../queries";
import admin from "../../services/admin";

/** Admin: add, import, list and delete teachers. */
const Teacher = () => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [adding, setAdding] = useState(false);
  const refreshTeachers = () => queryClient.invalidateQueries({ queryKey: keys.users.all });

  return (
    <>
      <div className="max-w-7xl mx-auto mt-10 px-4 py-8">
        <h1 className="text-3xl font-bold text-primary mb-16">{t("Teachers Management")}</h1>
        <div className="mx-auto max-w-xl flex items-center justify-center gap-6 mb-8">
          <Button onClick={() => setAdding(true)} className="flex items-center gap-2">
            <FaPlus aria-hidden="true" />
            {t("Add teacher")}
          </Button>
          <ImportCsvButton upload={admin.insertTeachers} onImported={refreshTeachers} />
        </div>
        <TeacherTable />
      </div>
      {adding && (
        <AddAccountModal
          role="teacher"
          create={admin.insertOneTeacher}
          onClose={() => setAdding(false)}
          onCreated={refreshTeachers}
        />
      )}
    </>
  );
};

export default Teacher;
