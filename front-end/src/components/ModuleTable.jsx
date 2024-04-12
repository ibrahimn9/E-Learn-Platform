import { useTranslation } from "react-i18next";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { keys, useEditors, useModules } from "../queries";
import moduleService from "../services/module";
import { notifyError, notifySuccess } from "../utils/notify";
import useConfirm from "../hooks/useConfirm";
import usePagination from "../hooks/usePagination";
import { TableStatus } from "./ui/QueryState";
import FilterBar from "./ui/FilterBar";
import SelectMenu from "./ui/SelectMenu";
import SearchInput from "./ui/SearchInput";
import Pagination from "./ui/Pagination";
import RowActions from "./ui/RowActions";
import EditModuleModal from "./EditModuleModal";

const PAGE_SIZE = 7;
const NO_FILTERS = { classes: [], modules: [], editors: [], teachers: [] };

/** "2CS/ISI": a year alone does not tell two classes apart. */
const classLabel = (cls) => (cls.specialty ? `${cls.name}/${cls.specialty}` : cls.name);

/** Keeps the first item of each id. */
const uniqueById = (items) => [...new Map(items.map((item) => [item.id, item])).values()];

/** The admin's list of modules, with filters, search, pagination, edit and delete. */
const ModuleTable = ({ allTeachers, classes }) => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const confirm = useConfirm();
  const modulesQuery = useModules();
  const modules = modulesQuery.data ?? [];
  const editors = uniqueById(useEditors().data ?? []);

  const [filters, setFilters] = useState(NO_FILTERS);
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState(null);
  const setFilter = (name) => (value) => setFilters((current) => ({ ...current, [name]: value }));

  // modules, their editors and the teachers' module lists all change together
  const refreshModules = () => {
    queryClient.invalidateQueries({ queryKey: keys.modules });
    queryClient.invalidateQueries({ queryKey: keys.users.all });
  };

  const teacherName = (id) => allTeachers.find((teacher) => teacher.id === id)?.fullName;

  const shown = modules.filter((module) => {
    const anyOf = (selected, test) => !selected.length || selected.some(test);
    return (
      (!search || module.name.toLowerCase().includes(search.toLowerCase())) &&
      anyOf(filters.classes, (id) => module.classIds.includes(id)) &&
      anyOf(filters.modules, (id) => id === module.id) &&
      anyOf(filters.teachers, (id) => module.teachers.includes(id)) &&
      anyOf(filters.editors, (id) => id === module.editorId)
    );
  });
  const { page, pageCount, pageItems, setPage } = usePagination(shown, PAGE_SIZE);

  const remove = async (module) => {
    const confirmed = await confirm({
      title: t("Delete {{name}}?", { name: module.name }),
      message: t("Its chapters, documents, videos, quizzes and assignments are deleted with it."),
    });
    if (!confirmed) return;
    try {
      const response = await moduleService.deleteModule(module.id);
      notifySuccess(response.data?.message, "Module deleted");
      refreshModules();
    } catch (error) {
      notifyError(error, "The module could not be deleted.");
    }
  };

  return (
    <div>
      <FilterBar
        onReset={() => setFilters(NO_FILTERS)}
        search={
          <SearchInput
            label={t("Search module")}
            value={search}
            onChange={(value) => {
              setSearch(value);
              setPage(1);
            }}
          />
        }
      >
        <SelectMenu
          label={t("Class")}
          multiple
          options={classes.map((cls) => ({
            value: cls.id,
            label: classLabel(cls),
          }))}
          value={filters.classes}
          onChange={setFilter("classes")}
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
          label={t("Editor")}
          multiple
          options={editors.map((editor) => ({ value: editor.id, label: editor.fullName }))}
          value={filters.editors}
          onChange={setFilter("editors")}
          searchPlaceholder={t("Search editor")}
        />
        <SelectMenu
          label={t("Teacher")}
          multiple
          options={allTeachers.map((teacher) => ({ value: teacher.id, label: teacher.fullName }))}
          value={filters.teachers}
          onChange={setFilter("teachers")}
          searchPlaceholder={t("Search teacher")}
        />
      </FilterBar>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[700px] table-fixed border-collapse shadow-md rounded-md overflow-hidden bg-surface">
          <thead>
            <tr>
              <th scope="col" className="p-2">
                {t("Module")}
              </th>
              <th scope="col" className="p-2">
                {t("Class")}
              </th>
              <th scope="col" className="p-2">
                {t("Editor")}
              </th>
              <th scope="col" className="p-2">
                {t("Teachers")}
              </th>
              <th scope="col" className="p-2">
                {t("Actions")}
              </th>
            </tr>
          </thead>
          <tbody>
            {pageItems.map((module) => (
              <tr key={module.id} className="text-center">
                <td className="p-4">{module.name}</td>
                <td className="p-4">
                  {classes
                    .filter((cls) => module.classIds.includes(cls.id))
                    .map(classLabel)
                    .join(", ") || "—"}
                </td>
                <td className="p-4">{teacherName(module.editorId) ?? "—"}</td>
                <td className="p-4">
                  {module.teachers.map(teacherName).filter(Boolean).join(", ") || "—"}
                </td>
                <td className="p-4">
                  <RowActions
                    name={module.name}
                    onEdit={() => setEditing(module)}
                    onDelete={() => remove(module)}
                  />
                </td>
              </tr>
            ))}
            <TableStatus
              query={modulesQuery}
              columns={5}
              isEmpty={!pageItems.length}
              emptyText={
                modules.length
                  ? t("No module matches the current filters.")
                  : t('No module yet: create the first one with "Add module".')
              }
            />
          </tbody>
        </table>
      </div>
      <Pagination page={page} pageCount={pageCount} onPageChange={setPage} />

      {editing && (
        <EditModuleModal
          module={editing}
          teachers={allTeachers}
          onClose={() => setEditing(null)}
          onSaved={refreshModules}
        />
      )}
    </div>
  );
};

export default ModuleTable;
