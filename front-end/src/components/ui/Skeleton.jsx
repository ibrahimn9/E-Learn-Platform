import { useTranslation } from "react-i18next";

/** Grey placeholder blocks shown while data loads. */
const Bar = ({ className = "" }) => (
  <div className={`animate-pulse rounded bg-gray5 ${className}`} aria-hidden="true" />
);

/** Placeholder rows for a table body. */
export const SkeletonRows = ({ rows = 5, columns = 5 }) =>
  Array.from({ length: rows }, (_, row) => (
    <tr key={row} aria-hidden="true">
      {Array.from({ length: columns }, (_, column) => (
        <td key={column} className="p-4">
          <Bar className="h-4 w-3/4" />
        </td>
      ))}
    </tr>
  ));

/** Placeholder cards for a grid of modules, chapters or videos. */
export const SkeletonCards = ({ count = 3 }) => {
  const { t } = useTranslation();
  return (
    <div
      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mt-6"
      role="status"
      aria-label={t("Loading")}
    >
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="bg-surface rounded-md p-6">
          <Bar className="h-5 w-1/2 mb-4" />
          <Bar className="h-4 w-full mb-2" />
          <Bar className="h-4 w-5/6 mb-2" />
          <Bar className="h-4 w-2/3" />
        </div>
      ))}
    </div>
  );
};
