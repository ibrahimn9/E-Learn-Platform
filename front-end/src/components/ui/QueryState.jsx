import { useTranslation } from "react-i18next";
import { errorMessage } from "../../utils/apiError";
import { SkeletonCards, SkeletonRows } from "./Skeleton";

/** A friendly box for "nothing here yet", with an optional hint or action. */
export const EmptyState = ({ title, hint, children }) => (
  <div className="bg-surface rounded-md p-10 mt-6 text-center">
    <p className="text-lg font-medium text-darkGray">{title}</p>
    {hint && <p className="mt-2 text-gray">{hint}</p>}
    {children}
  </div>
);

/** The request failed: the server's message and a retry button. */
export const ErrorState = ({ error, onRetry, fallback = "This content could not be loaded." }) => {
  const { t } = useTranslation();
  return (
    <div
      role="alert"
      className="bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-800 dark:text-red-200 rounded-md p-6 mt-6 text-center"
    >
      <p>{errorMessage(error, t(fallback))}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 py-2 px-5 rounded-md bg-surface border border-red-300 dark:border-red-800 font-medium hover:bg-red-100 dark:hover:bg-red-900/40"
        >
          {t("Try again")}
        </button>
      )}
    </div>
  );
};

/**
 * Renders the states of a TanStack query: a skeleton while it loads, the
 * error with a retry button, an empty state when `isEmpty(data)`, and the
 * children (a function of the data) otherwise.
 */
const QueryState = ({
  query,
  skeleton = <SkeletonCards />,
  isEmpty = (data) => Array.isArray(data) && data.length === 0,
  empty,
  errorText,
  children,
}) => {
  if (query.isPending) return skeleton;
  if (query.isError) {
    return <ErrorState error={query.error} onRetry={() => query.refetch()} fallback={errorText} />;
  }
  if (empty && isEmpty(query.data)) return empty;
  return children(query.data);
};

export default QueryState;

/**
 * The status rows of a table body: skeleton rows while the query loads, the
 * error across the table, or `emptyText` when there is no row to show.
 */
export const TableStatus = ({ query, columns, isEmpty, emptyText }) => {
  if (query.isPending) return <SkeletonRows columns={columns} />;
  if (query.isError) {
    return (
      <tr>
        <td colSpan={columns} className="px-4 pb-6">
          <ErrorState error={query.error} onRetry={() => query.refetch()} />
        </td>
      </tr>
    );
  }
  if (!isEmpty) return null;
  return (
    <tr>
      <td colSpan={columns} className="p-6 text-center text-gray">
        {emptyText}
      </td>
    </tr>
  );
};
