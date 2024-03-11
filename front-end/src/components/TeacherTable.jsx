import { useTranslation } from "react-i18next";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { keys, useModules, useUsers } from "../queries";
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

const PAGE_SIZE = 7;
const NO_FILTERS = { status: null, modules: [], role: null };
const STATUS_OPTIONS = [
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
];
const ROLE_OPTIONS = [
  { value: "editor", label: "Editor" },
  { value: "teacher", label: "Not an editor" },
];

const isEditor = (teacher) => (teacher.modules ?? []).some((module) => module.isEditor);

/** The admin's list of teachers, with filters, search, pagination and delete. */
const TeacherTable = () => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const confirm = useConfirm();
  const teachersQuery = useUsers("teacher");
  const teachers = teachersQuery.data ?? [];
  const modules = useModules().data ?? [];

  const [filters, setFilters] = useState(NO_FILTERS);
  const [search, setSearch] = useState("");
  const setFilter = (name) => (value) => setFilters((current) => ({ ...current, [name]: value }));

  const shown = teachers.filter(
    (teacher) =>
      (!search || teacher.fullName.toLowerCase().includes(search.toLowerCase())) &&
      (!filters.modules.length ||
        teacher.modules.some((module) => filters.modules.includes(module.moduleId))) &&
      (!filters.role || isEditor(teacher) === (filters.role === "editor")) &&
      (!filters.status || (filters.status === "active") === (teacher.isVerified === 1))
  );
  const { page, pageCount, pageItems, setPage } = usePagination(shown, PAGE_SIZE);

  const remove = async (teacher) => {
    const confirmed = await confirm({
      title: t("Delete {{name}}?", { name: teacher.fullName }),
      message: isEditor(teacher)
        ? t("They edit at least one module: choose another editor for it first.")
        : t("Their account is deleted and they are removed from their modules and cohorts."),
    });
    if (!confirmed) return;
    try {
      const response = await admin.deleteTeacherById(teacher.id);
      notifySuccess(response.data?.message, t("Teacher deleted"));
      queryClient.invalidateQueries({ queryKey: keys.users.all });
      queryClient.invalidateQueries({ queryKey: keys.modules });
    } catch (error) {
      notifyError(error, t("The teacher could not be deleted."));
    }
  };

  return (
    <div>
      <FilterBar
        onReset={() => setFilters(NO_FILTERS)}
        search={
          <SearchInput
            label={t("Search teacher name")}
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
          label={t("Module")}
          multiple
          options={modules.map((module) => ({ value: module.id, label: module.name }))}
          value={filters.modules}
          onChange={setFilter("modules")}
          searchPlaceholder={t("Search module")}
        />
        <SelectMenu
          label={t("Type")}
          options={ROLE_OPTIONS.map((option) => ({ ...option, label: t(option.label) }))}
          value={filters.role}
          onChange={setFilter("role")}
        />
      </FilterBar>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[700px] table-fixed border-collapse shadow-md rounded-md overflow-hidden bg-surface">
          <thead>
            <tr>
              <th scope="col" className="p-2">
                {t("Teacher")}
              </th>
              <th scope="col" className="p-2">
                {t("Email")}
              </th>
              <th scope="col" className="p-2">
                {t("Status")}
              </th>
              <th scope="col" className="p-2">
                {t("Modules")}
              </th>
              <th scope="col" className="p-2">
                {t("Type")}
              </th>
              <th scope="col" className="p-2">
                {t("Actions")}
              </th>
            </tr>
          </thead>
          <tbody>
            {pageItems.map((teacher) => (
              <tr key={teacher.id} className="text-center">
                <td className="p-4">{teacher.fullName}</td>
                <td className="p-4 break-words">{teacher.email}</td>
                <td className="p-4">{teacher.isVerified === 1 ? t("Active") : t("Inactive")}</td>
                <td className="p-4">
                  {teacher.modules.length
                    ? teacher.modules.map((module, index) => (
                        <span
                          key={module.moduleId}
                          className={module.isEditor ? "font-semibold" : undefined}
                          title={module.isEditor ? t("Editor of this module") : undefined}
                        >
                          {index ? ", " : ""}
                          {module.moduleName}
                        </span>
                      ))
                    : "—"}
                </td>
                <td className="p-4">{isEditor(teacher) ? t("Editor") : t("Not an editor")}</td>
                <td className="p-4">
                  <RowActions name={teacher.fullName} onDelete={() => remove(teacher)} />
                </td>
              </tr>
            ))}
            <TableStatus
              query={teachersQuery}
              columns={6}
              isEmpty={!pageItems.length}
              emptyText={
                teachers.length
                  ? t("No teacher matches the current filters.")
                  : t("No teacher yet: add one or import a CSV file.")
              }
            />
          </tbody>
        </table>
      </div>
      <Pagination page={page} pageCount={pageCount} onPageChange={setPage} />
    </div>
  );
};

export default TeacherTable;
