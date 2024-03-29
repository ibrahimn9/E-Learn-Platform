import { useTranslation } from "react-i18next";
import { useState } from "react";
import { FaChevronRight, FaChevronDown } from "react-icons/fa";
import { ImRadioUnchecked, ImCheckmark } from "react-icons/im";
import { fileUrl } from "../services/http";

/**
 * The outline of one or more modules beside their content: chapters that
 * unfold into their documents. The first chapter starts open; documents
 * whose id is in `finished` are ticked.
 */
const CourseOutline = ({ modules = [], finished = [], className = "" }) => {
  const { t } = useTranslation();
  const done = new Set(finished);
  // chapters the reader opened or closed; the others follow the default
  const [toggled, setToggled] = useState({});
  const firstChapterId = modules[0]?.chapters?.[0]?.id;
  const isOpen = (chapterId) => toggled[chapterId] ?? chapterId === firstChapterId;
  const toggle = (chapterId) =>
    setToggled((current) => ({ ...current, [chapterId]: !isOpen(chapterId) }));

  return (
    <aside className={`bg-surface rounded-md shadow-sm p-4 ${className}`}>
      <nav aria-label={t("Course outline")} className="max-h-[70vh] overflow-y-auto">
        {modules.map((module) => (
          <section key={module.id}>
            <h2 className="text-primary text-lg font-medium">{module.name}</h2>
            <ul>
              {module.chapters?.map((chapter) => {
                const open = isOpen(chapter.id);
                const listId = `outline-chapter-${chapter.id}`;
                return (
                  <li key={chapter.id} className="mt-2 ms-3">
                    <button
                      type="button"
                      onClick={() => toggle(chapter.id)}
                      aria-expanded={open}
                      aria-controls={listId}
                      className="flex items-center gap-2 text-primary text-start rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-blueState"
                    >
                      {open ? (
                        <FaChevronDown aria-hidden="true" />
                      ) : (
                        <FaChevronRight className="rtl:-scale-x-100" aria-hidden="true" />
                      )}
                      {chapter.title}
                    </button>
                    {open && (
                      <ul id={listId} className="mt-1 ms-6 space-y-1">
                        {chapter.documents.map((doc) => (
                          <li key={doc.id} className="flex items-center gap-2">
                            {done.has(doc.id) ? (
                              <ImCheckmark
                                className="text-green-600 dark:text-green-400 shrink-0"
                                aria-hidden="true"
                              />
                            ) : (
                              <ImRadioUnchecked className="text-gray shrink-0" aria-hidden="true" />
                            )}
                            {done.has(doc.id) && <span className="sr-only">{t("Finished:")}</span>}
                            <a
                              href={fileUrl(doc.file)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-darkGray2 hover:text-link hover:underline"
                            >
                              {doc.title}
                            </a>
                          </li>
                        ))}
                        {!chapter.documents.length && (
                          <li className="text-gray text-sm">{t("No document yet")}</li>
                        )}
                      </ul>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </nav>
    </aside>
  );
};

export default CourseOutline;
