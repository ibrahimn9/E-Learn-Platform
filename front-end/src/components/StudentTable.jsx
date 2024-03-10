import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { keys, useClasses, useCohorts, useUsers } from "../queries";
import admin from "../services/admin";
import { notifyError, notifySuccess } from "../utils/notify";
import useConfirm from "../hooks/useConfirm";
import usePagination from "../hooks/usePagination";
import { TableStatus } from "./ui/QueryState";
import FilterBar from "./ui/FilterBar";
import SelectMenu from "./ui/SelectMenu";
import SearchInput from "./ui/SearchInput";
import Pagination from "./ui/Pagination";
import RowActions from "./ui/RowActions";
import EditStudentModal from "./EditStudentModal";

const PAGE_SIZE = 7;
const NO_FILTERS = { status: null, classes: [], cohorts: [] };
const STATUS_OPTIONS = [
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
];

const classLabel = (cls) => (cls.specialty ? `${cls.name}/${cls.specialty}` : cls.name);
/** A cohort belongs to a class when name and specialty both match. */
const inClass = (cohort, cls) =>
  cls.name === cohort.name && (cls.specialty ?? null) === (cohort.specialty ?? null);

/** The admin's list of students, with filters, search, pagination, edit and delete. */
const StudentTable = () => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const confirm = useConfirm();
  const studentsQuery = useUsers("student");
  const students = studentsQuery.data ?? [];
  const classes = useClasses().data ?? [];
  const cohorts = useCohorts().data ?? [];

  const [filters, setFilters] = useState(NO_FILTERS);
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState(null);
  const setFilter = (name) => (value) => setFilters((current) => ({ ...current, [name]: value }));
  const refreshStudents = () => queryClient.invalidateQueries({ queryKey: keys.users.all });

  const cohortOf = (student) => cohorts.find((cohort) => cohort.id === student.cohortId);
  const selectedClasses = classes.filter((cls) => filters.classes.includes(cls.id));
  // the group filter offers the cohorts of the selected classes, or all of them
  const cohortOptions = selectedClasses.length
    ? cohorts.filter((cohort) => selectedClasses.some((cls) => inClass(cohort, cls)))
    : cohorts;

  const shown = students.filter((student) => {
    const cohort = cohortOf(student);
    return (
      (!search || student.fullName.toLowerCase().includes(search.toLowerCase())) &&
      (!selectedClasses.length ||
        (cohort && selectedClasses.some((cls) => inClass(cohort, cls)))) &&
      (!filters.cohorts.length || filters.cohorts.includes(student.cohortId)) &&
      (!filters.status || (filters.status === "active") === (student.isVerified === 1))
    );
  });
  const { page, pageCount, pageItems, setPage } = usePagination(shown, PAGE_SIZE);

  const remove = async (student) => {
    const confirmed = await confirm({
      title: t("Delete {{name}}?", { name: student.fullName }),
      message: t("Their account, quiz results and submissions are deleted."),
    });
    if (!confirmed) return;
    try {
      const response = await admin.deleteStudentById(student.id);
      notifySuccess(response.data?.message, t("Student deleted"));
      refreshStudents();
    } catch (error) {
      notifyError(error, t("The student could not be deleted."));
    }
  };

  return (
    <div>
      <FilterBar
        onReset={() => setFilters(NO_FILTERS)}
        search={
          <SearchInput
            label={t("Search student name")}
            value={search}
            onChange={(value) => {
              setSearch(value);
              setPage(1);
            }}
          />
        }
      >
        <SelectMenu
          label={t("Status")}
          options={STATUS_OPTIONS.map((option) => ({ ...option, label: t(option.label) }))}
          value={filters.status}
          onChange={setFilter("status")}
        />
        <SelectMenu
          label={t("Class")}
          multiple
          options={classes.map((cls) => ({ value: cls.id, label: classLabel(cls) }))}
          value={filters.classes}
          onChange={setFilter("classes")}
        />
        <SelectMenu
          label={t("Group")}
          multiple
          options={cohortOptions.map((cohort) => ({
            value: cohort.id,
            label: `${cohort.name}${cohort.specialty ? `/${cohort.specialty}` : ""} - G${
              cohort.groupNumber
            }`,
          }))}
          value={filters.cohorts}
          onChange={setFilter("cohorts")}
        />
      </FilterBar>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[700px] table-fixed border-collapse shadow-md rounded-md overflow-hidden bg-surface">
          <thead>
            <tr>
              <th scope="col" className="p-2">
                {t("Student")}
              </th>
              <th scope="col" className="p-2">
                {t("Email")}
              </th>
              <th scope="col" className="p-2">
                {t("Status")}
              </th>
              <th scope="col" className="p-2">
                {t("Year")}
              </th>
              <th scope="col" className="p-2">
                {t("Group")}
              </th>
              <th scope="col" className="p-2">
                {t("Actions")}
              </th>
            </tr>
          </thead>
          <tbody>
            {pageItems.map((student) => {
              const cohort = cohortOf(student);
              return (
                <tr key={student.id} className="text-center">
                  <td className="p-4">{student.fullName}</td>
                  <td className="p-4 break-words">{student.email}</td>
                  <td className="p-4">{student.isVerified === 1 ? t("Active") : t("Inactive")}</td>
                  <td className="p-4">{cohort?.name ?? "—"}</td>
                  <td className="p-4">{cohort?.groupNumber ?? "—"}</td>
                  <td className="p-4">
                    <RowActions
                      name={student.fullName}
                      onEdit={() => setEditing(student)}
                      onDelete={() => remove(student)}
                    />
                  </td>
                </tr>
              );
            })}
            <TableStatus
              query={studentsQuery}
              columns={6}
              isEmpty={!pageItems.length}
              emptyText={
                students.length
                  ? t("No student matches the current filters.")
                  : t("No student yet: add one or import a CSV file.")
              }
            />
          </tbody>
        </table>
      </div>
      <Pagination page={page} pageCount={pageCount} onPageChange={setPage} />

      {editing && (
        <EditStudentModal
          student={editing}
          groupNumber={cohortOf(editing)?.groupNumber}
          onClose={() => setEditing(null)}
          onSaved={refreshStudents}
        />
      )}
    </div>
  );
};

export default StudentTable;
