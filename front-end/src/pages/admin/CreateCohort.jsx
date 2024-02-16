import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { FaPlus } from "react-icons/fa6";
import { AdminNav, CohortTable } from "../../components";
import AddCohortModal from "../../components/AddCohortModal";
import Button from "../../components/ui/Button";
import { keys, useClasses, useUsers } from "../../queries";

/** Admin: create, list, edit and delete cohorts. */
const CreateCohort = () => {
  const queryClient = useQueryClient();
  const teachers = useUsers("teacher").data ?? [];
  const classes = useClasses().data ?? [];
  const [adding, setAdding] = useState(false);

  return (
    <div className="h-auto min-h-screen bg-[#EFF5FF] overflow-hidden">
      <AdminNav />
      <main className="max-w-7xl mx-auto mt-10 px-4 py-8">
        <h1 className="text-3xl font-bold text-primary mb-16">Cohort Management</h1>
        <div className="mx-auto max-w-xl flex items-center justify-center gap-6 mb-8">
          <Button onClick={() => setAdding(true)} className="flex items-center gap-2">
            <FaPlus aria-hidden="true" />
            Add cohort
          </Button>
        </div>
        <CohortTable allTeachers={teachers} />
      </main>
      {adding && (
        <AddCohortModal
          teachers={teachers}
          classes={classes}
          onClose={() => setAdding(false)}
          onCreated={() => queryClient.invalidateQueries({ queryKey: keys.cohorts })}
        />
      )}
    </div>
  );
};

export default CreateCohort;
