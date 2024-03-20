import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { MdDeleteOutline } from "react-icons/md";
import { fileUrl } from "../../services/http";
import { formatDateTime } from "../../utils/datetime";

const actionClass =
  "flex-1 flex justify-center items-center text-sm py-2 bg-blueState text-white rounded-md font-medium hover:opacity-90";

/** An assignment of a module: deadline, statement file and the way to its submissions. */
const AssignmentCard = ({ assignment, canDelete, onDelete }) => {
  const { t } = useTranslation();
  const deadline = new Date(assignment.timeEnd);
  const closed = deadline < new Date();
  return (
    <article className="p-4 bg-surface rounded-md shadow-md flex flex-col justify-between gap-3">
      <div className="flex justify-between items-start gap-3">
        <h2 className="pt-2 font-medium text-xl">{assignment.name}</h2>
        {canDelete && (
          <button
            type="button"
            onClick={onDelete}
            aria-label={t("Delete the assignment {{name}}", { name: assignment.name })}
            className="text-red-600 dark:text-red-400 text-2xl hover:opacity-80 shrink-0"
          >
            <MdDeleteOutline aria-hidden="true" />
          </button>
        )}
      </div>
      <p className="text-gray text-sm">
        {closed ? t("Closed on") : t("Due")}{" "}
        <time dateTime={deadline.toISOString()}>{formatDateTime(deadline)}</time>
      </p>
      <div className="flex justify-between items-center gap-3">
        <a
          href={fileUrl(assignment.uploadedLink)}
          target="_blank"
          rel="noopener noreferrer"
          className={actionClass}
        >
          {t("Statement")}
        </a>
        <Link to={`${assignment.id}`} className={actionClass}>
          {t("Submissions")}
        </Link>
      </div>
    </article>
  );
};

export default AssignmentCard;
