import { useTranslation } from "react-i18next";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { keys, useClasses, useCohorts } from "../queries";
import cohortService from "../services/cohort";
import { notifyError, notifySuccess } from "../utils/notify";
import useConfirm from "../hooks/useConfirm";
import usePagination from "../hooks/usePagination";
import { TableStatus } from "./ui/QueryState";
import FilterBar from "./ui/FilterBar";
import SelectMenu from "./ui/SelectMenu";
import SearchInput from "./ui/SearchInput";
import Pagination from "./ui/Pagination";
import RowActions from "./ui/RowActions";
import EditCohortModal from "./EditCohortModal";

const PAGE_SIZE = 7;
const NO_FILTERS = { className: null, specialty: null };

const unique = (values) => [...new Set(values.filter(Boolean))];

/** The admin's list of cohorts, with filters, group search, pagination, edit and delete. */
const CohortTable = ({ allTeachers }) => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const confirm = useConfirm();
  const cohortsQuery = useCohorts();
  const cohorts = cohortsQuery.data ?? [];
  const classes = useClasses().data ?? [];

  const [filters, setFilters] = useState(NO_FILTERS);
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState(null);
  const refreshCohorts = () => queryClient.invalidateQueries({ queryKey: keys.cohorts });

  const classNames = unique(classes.map((cls) => cls.name));
  // specialties of the chosen class, or of every class
  const specialties = unique(
    classes
      .filter((cls) => !filters.className || cls.name === filters.className)
      .map((cls) => cls.specialty)
  );
  const teacherName = (id) => allTeachers.find((teacher) => teacher.id === id)?.fullName;

  const shown = cohorts.filter(
    (cohort) =>
      (!search.trim() || String(cohort.groupNumber) === search.trim()) &&
      (!filters.className || cohort.name === filters.className) &&
      (!filters.specialty || cohort.specialty === filters.specialty)
  );
  const { page, pageCount, pageItems, setPage } = usePagination(shown, PAGE_SIZE);

  const remove = async (cohort) => {
    const confirmed = await confirm({
      title: t("Delete {{name}} group {{number}}?", {
        name: cohort.name,
        number: cohort.groupNumber,
      }),
      message: t("Its students stay, without a group, until they are moved to another one."),
    });
    if (!confirmed) return;
    try {
      const response = await cohortService.deleteCohort(cohort.id);
      notifySuccess(response.data?.message, t("Cohort deleted"));
      refreshCohorts();
    } catch (error) {
      notifyError(error, t("The cohort could not be deleted."));
    }
  };

  return (
    <div>
      <FilterBar
        onReset={() => setFilters(NO_FILTERS)}
        search={
          <SearchInput
            label={t("Search group number")}
            inputMode="numeric"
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
          options={classNames.map((name) => ({ value: name, label: name }))}
          value={filters.className}
          onChange={(className) => setFilters({ className, specialty: null })}
        />
        <SelectMenu
          label={t("Specialty")}
          options={specialties.map((name) => ({ value: name, label: name }))}
          value={filters.specialty}
          onChange={(specialty) => setFilters((current) => ({ ...current, specialty }))}
        />
      </FilterBar>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[700px] table-fixed border-collapse shadow-md rounded-md overflow-hidden bg-surface">
          <thead>
            <tr>
              <th scope="col" className="p-2">
                {t("Class")}
              </th>
              <th scope="col" className="p-2">
                {t("Specialty")}
              </th>
              <th scope="col" className="p-2">
                {t("Group")}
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
            {pageItems.map((cohort) => (
              <tr key={cohort.id} className="text-center">
                <td className="p-4">{cohort.name}</td>
                <td className="p-4">{cohort.specialty ?? "—"}</td>
                <td className="p-4">{cohort.groupNumber}</td>
                <td className="p-4">
                  {cohort.teachers.map(teacherName).filter(Boolean).join(", ") || "—"}
                </td>
                <td className="p-4">
                  <RowActions
                    name={t("{{name}} group {{number}}", {
                      name: cohort.name,
                      number: cohort.groupNumber,
                    })}
                    onEdit={() => setEditing(cohort)}
                    onDelete={() => remove(cohort)}
                  />
                </td>
              </tr>
            ))}
            <TableStatus
              query={cohortsQuery}
              columns={5}
              isEmpty={!pageItems.length}
              emptyText={
                cohorts.length
                  ? t("No cohort matches the current filters.")
                  : t('No cohort yet: create the first one with "Add cohort".')
              }
            />
          </tbody>
        </table>
      </div>
      <Pagination page={page} pageCount={pageCount} onPageChange={setPage} />

      {editing && (
        <EditCohortModal
          cohort={editing}
          teachers={allTeachers}
          onClose={() => setEditing(null)}
          onSaved={refreshCohorts}
        />
      )}
    </div>
  );
};

export default CohortTable;
