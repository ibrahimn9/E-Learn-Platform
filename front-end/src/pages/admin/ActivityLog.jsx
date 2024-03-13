import { useTranslation } from "react-i18next";
import { useState } from "react";
import FilterBar from "../../components/ui/FilterBar";
import Pagination from "../../components/ui/Pagination";
import SearchInput from "../../components/ui/SearchInput";
import SelectMenu from "../../components/ui/SelectMenu";
import { TableStatus } from "../../components/ui/QueryState";
import useDebounced from "../../hooks/useDebounced";
import { useAuditLog } from "../../queries";
import { ENTITY_TYPES, actionLabel, actionsOf, auditLogParams } from "../../utils/auditLog";
import { formatDateTime, timeAgo } from "../../utils/datetime";

const NO_FILTERS = { entityType: null, action: null, from: "", to: "" };

const dateInputClass =
  "h-[35px] px-3 border-s border-line bg-transparent text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-blueState";

/** Admin: who added, changed or deleted which account, cohort, class or module, and when. */
const ActivityLog = () => {
  const { t } = useTranslation();
  const [filters, setFilters] = useState(NO_FILTERS);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const q = useDebounced(search.trim());
  const logQuery = useAuditLog(auditLogParams({ ...filters, q }, page));
  const entries = logQuery.data?.data ?? [];
  const meta = logQuery.data?.meta;

  const setFilter = (name) => (value) => {
    setFilters((current) => ({
      ...current,
      [name]: value,
      // an action of another kind of record would match nothing
      ...(name === "entityType" && { action: null }),
    }));
    setPage(1);
  };
  const filtered = Boolean(q || Object.values(filters).some(Boolean));

  return (
    <div className="max-w-7xl mx-auto mt-10 px-4 py-8">
      <h1 className="text-3xl font-bold text-primary">{t("Activity log")}</h1>
      <p className="mt-2 mb-10 text-gray">
        {t("Every account, cohort, class and module an admin added, changed or deleted.")}
      </p>

      <FilterBar
        onReset={() => {
          setFilters(NO_FILTERS);
          setSearch("");
          setPage(1);
        }}
        search={
          <SearchInput
            label={t("Search the log")}
            value={search}
            onChange={(value) => {
              setSearch(value);
              setPage(1);
            }}
          />
        }
      >
        <SelectMenu
          label={t("Record")}
          options={ENTITY_TYPES.map((type) => ({ ...type, label: t(type.label) }))}
          value={filters.entityType}
          onChange={setFilter("entityType")}
        />
        <SelectMenu
          label={t("Action")}
          options={actionsOf(filters.entityType).map((action) => ({
            ...action,
            label: t(action.label),
          }))}
          value={filters.action}
          onChange={setFilter("action")}
        />
        <label className="flex items-center">
          <span className="sr-only">{t("From")}</span>
          <input
            type="date"
            className={dateInputClass}
            value={filters.from}
            max={filters.to || undefined}
            onChange={(event) => setFilter("from")(event.target.value)}
            aria-label={t("From")}
          />
        </label>
        <label className="flex items-center">
          <span className="sr-only">{t("To")}</span>
          <input
            type="date"
            className={dateInputClass}
            value={filters.to}
            min={filters.from || undefined}
            onChange={(event) => setFilter("to")(event.target.value)}
            aria-label={t("To")}
          />
        </label>
      </FilterBar>

      {meta && (
        <p className="mb-2 text-sm text-gray" aria-live="polite">
          {t("{{count}} entries", { count: meta.total })}
        </p>
      )}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] border-collapse shadow-md rounded-md overflow-hidden bg-surface">
          <thead>
            <tr className="text-start">
              <th scope="col" className="p-3 w-48">
                {t("When")}
              </th>
              <th scope="col" className="p-3 w-48">
                {t("Admin")}
              </th>
              <th scope="col" className="p-3 w-48">
                {t("Action")}
              </th>
              <th scope="col" className="p-3">
                {t("Details")}
              </th>
            </tr>
          </thead>
          <tbody>
            {entries.map((entry) => (
              <tr key={entry.id} className="border-t border-gray5 align-top text-start">
                <td className="p-3">
                  <time dateTime={entry.createdAt} title={timeAgo(entry.createdAt)}>
                    {formatDateTime(entry.createdAt)}
                  </time>
                </td>
                <td className="p-3">{entry.actorName}</td>
                <td className="p-3 font-medium text-darkGray">{t(actionLabel(entry.action))}</td>
                <td className="p-3 break-words">{entry.summary}</td>
              </tr>
            ))}
            <TableStatus
              query={logQuery}
              columns={4}
              isEmpty={!entries.length}
              emptyText={
                filtered
                  ? t("No entry matches the current filters.")
                  : t("Nothing has been changed yet.")
              }
            />
          </tbody>
        </table>
      </div>
      <Pagination
        page={meta?.page ?? page}
        pageCount={meta?.totalPages ?? 1}
        onPageChange={setPage}
      />
    </div>
  );
};

export default ActivityLog;
