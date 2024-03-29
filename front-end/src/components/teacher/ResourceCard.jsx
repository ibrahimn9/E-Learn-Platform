import { useTranslation } from "react-i18next";
import { MdDeleteOutline } from "react-icons/md";
import { resourceType } from "../../constants/resourceTypes";
import { safeHref } from "../../utils/safeUrl";

/** An external link shared with a module, with its kind shown as an icon. */
const ResourceCard = ({ resource, canDelete, onDelete }) => {
  const { t } = useTranslation();
  const { Icon, label } = resourceType(resource.type);
  return (
    <article className="relative flex flex-col rounded-md shadow-md overflow-hidden min-h-[200px]">
      <span
        className="absolute end-3 top-3 flex justify-center items-center w-10 h-10 rounded-full bg-navy text-white text-xl"
        title={label}
      >
        <Icon aria-hidden="true" />
        <span className="sr-only">{label}</span>
      </span>
      <div className="bg-blueState p-4 pe-16 flex-1">
        <a
          href={safeHref(resource.link)}
          target="_blank"
          rel="noopener noreferrer"
          className="text-white underline break-words"
        >
          {resource.link}
        </a>
      </div>
      <div className="bg-surface p-4 flex-1 flex justify-between items-start gap-3">
        <p>{resource.description}</p>
        {canDelete && (
          <button
            type="button"
            onClick={onDelete}
            aria-label={t("Delete the resource {{name}}", { name: resource.description })}
            className="text-red-600 dark:text-red-400 text-2xl hover:opacity-80 shrink-0"
          >
            <MdDeleteOutline aria-hidden="true" />
          </button>
        )}
      </div>
    </article>
  );
};

export default ResourceCard;
