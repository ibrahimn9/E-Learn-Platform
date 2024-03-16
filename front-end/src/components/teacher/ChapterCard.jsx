import { useTranslation } from "react-i18next";
import { FaChevronRight } from "react-icons/fa";
import { MdDelete } from "react-icons/md";
import { fileUrl } from "../../services/http";
import Button from "../ui/Button";

/** A chapter and its documents; the module editor can add or delete documents and the chapter. */
const ChapterCard = ({ chapter, canEdit, onAddDocument, onDeleteDocument, onDeleteChapter }) => {
  const { t } = useTranslation();
  return (
    <article className="py-4 px-6 sm:px-4 md:px-8 bg-surface rounded-md flex flex-col">
      <h2 className="font-medium">{chapter.title}</h2>
      <ul className="mb-6 mt-4 ms-2 min-h-[120px] space-y-1">
        {chapter.documents.map((doc) => (
          <li key={doc.id} className="flex items-center gap-2 text-primary">
            <FaChevronRight aria-hidden="true" className="rtl:-scale-x-100 shrink-0" />
            <a
              href={fileUrl(doc.file)}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:underline break-words"
            >
              {doc.title}
            </a>
            {canEdit && (
              <button
                type="button"
                onClick={() => onDeleteDocument(doc)}
                aria-label={t("Delete document {{title}}", { title: doc.title })}
                className="ms-auto text-lg text-gray hover:text-red-700 dark:hover:text-red-300"
              >
                <MdDelete aria-hidden="true" />
              </button>
            )}
          </li>
        ))}
        {!chapter.documents.length && (
          <li className="text-gray text-sm">{t("No document yet.")}</li>
        )}
      </ul>
      {canEdit && (
        <div className="mt-auto flex justify-between items-center gap-3">
          <Button className="flex-1 text-sm" onClick={onAddDocument}>
            {t("Add document")}
          </Button>
          <Button
            variant="secondary"
            className="flex-1 text-sm !border-[#B34168] !text-[#B34168] hover:!bg-red-50 dark:hover:!bg-red-950/40"
            onClick={onDeleteChapter}
          >
            {t("Delete chapter")}
          </Button>
        </div>
      )}
    </article>
  );
};

export default ChapterCard;
