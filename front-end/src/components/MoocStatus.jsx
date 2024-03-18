import { useTranslation } from "react-i18next";
import { formatDuration } from "../utils/format";

/**
 * State of an uploaded video: "Processing…" while the background job
 * transcodes it, an error when it failed, its length once ready.
 */
const MoocStatus = ({ mooc }) => {
  const { t } = useTranslation();
  if (mooc.status === "processing") {
    return (
      <span
        className="inline-flex items-center gap-1 rounded-full bg-amber-100 dark:bg-amber-900/40 px-2 py-0.5 text-xs font-medium text-amber-800 dark:text-amber-200"
        role="status"
      >
        <span className="h-2 w-2 animate-pulse rounded-full bg-amber-500" aria-hidden="true" />
        {t("Processing…")}
      </span>
    );
  }
  if (mooc.status === "failed") {
    return (
      <span className="rounded-full bg-red-100 dark:bg-red-900/40 px-2 py-0.5 text-xs font-medium text-red-800 dark:text-red-200">
        {t("Processing failed: delete it and upload again")}
      </span>
    );
  }
  const length = formatDuration(mooc.durationSeconds);
  return length ? (
    <span className="rounded bg-black/70 px-1.5 py-0.5 text-xs font-medium text-white">
      {length}
    </span>
  ) : null;
};

export default MoocStatus;
