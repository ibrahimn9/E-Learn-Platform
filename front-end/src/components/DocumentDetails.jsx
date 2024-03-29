import { useTranslation } from "react-i18next";
import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { keys, useModuleProgress } from "../queries";
import { FaChevronDown, FaChevronRight } from "react-icons/fa";
import images from "../constants/images";
import progress from "../services/progress";
import { fileUrl } from "../services/http";
import ProgressBar from "./ui/ProgressBar";

const DocumentDetails = ({ chapters = [] }) => {
  const { t } = useTranslation();
  const { moduleId } = useParams();
  const [openChapters, setOpenChapters] = useState({});
  const queryClient = useQueryClient();
  const progressKey = keys.moduleProgress(moduleId);
  // finished documents are stored on the server, per student
  const finished = new Set(useModuleProgress(moduleId).data?.documents ?? []);

  // the first chapter starts open
  useEffect(() => {
    if (chapters.length) {
      setOpenChapters((prev) => ({ [chapters[0].id]: true, ...prev }));
    }
  }, [chapters]);

  const toggleChapter = (chapterId) =>
    setOpenChapters((prev) => ({ ...prev, [chapterId]: !prev[chapterId] }));

  // optimistic: the checkbox flips at once and flips back if the server refuses
  const toggleMutation = useMutation({
    mutationFn: ({ docId, next }) => progress.setDocumentFinished(docId, next),
    onMutate: async ({ docId, next }) => {
      await queryClient.cancelQueries({ queryKey: progressKey });
      const previous = queryClient.getQueryData(progressKey);
      queryClient.setQueryData(progressKey, (data) => {
        const ids = data?.documents ?? [];
        return {
          ...data,
          documents: next ? [...ids, docId] : ids.filter((id) => id !== docId),
        };
      });
      return { previous };
    },
    onError: (_error, _vars, context) => queryClient.setQueryData(progressKey, context.previous),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: progressKey });
      // the percentage on the home page
      queryClient.invalidateQueries({ queryKey: ["student-modules"] });
    },
  });
  const toggleFinished = (docId) => toggleMutation.mutate({ docId, next: !finished.has(docId) });
  const error = toggleMutation.isError ? t("Your progress could not be saved, please retry.") : "";

  if (!chapters.length) {
    return (
      <div className="bg-surface p-10 mt-4 rounded-md text-center text-gray">
        {t("No chapter has been published in this module yet.")}
      </div>
    );
  }

  const total = chapters.reduce((sum, c) => sum + (c.documents?.length || 0), 0);
  const done = chapters.reduce(
    (sum, c) => sum + (c.documents || []).filter((d) => finished.has(d.id)).length,
    0
  );

  return (
    <div className="bg-surface p-6 pe-12 mt-4 rounded-md min-h-[500px]">
      {total > 0 && (
        <ProgressBar
          className="ms-3 mb-4 max-w-md"
          label={t("{{done}} of {{total}} documents finished", { done, total })}
          percent={(done / total) * 100}
        />
      )}
      {error && (
        <p
          role="alert"
          className="ms-3 mb-4 px-4 py-2 rounded-md bg-red-100 dark:bg-red-900/40 text-red-800 dark:text-red-200"
        >
          {error}
        </p>
      )}
      {chapters.map((chapter) => (
        <div key={chapter.id} className="mt-2 ms-3">
          <button
            type="button"
            onClick={() => toggleChapter(chapter.id)}
            aria-expanded={!!openChapters[chapter.id]}
            className="flex items-center gap-2 text-primary"
          >
            {openChapters[chapter.id] ? (
              <FaChevronDown />
            ) : (
              <FaChevronRight className="rtl:-scale-x-100" />
            )}
            <span className="text-2xl font-medium">{chapter.title}</span>
          </button>
          {openChapters[chapter.id] && !chapter.documents?.length && (
            <p className="mt-4 ms-6 text-gray">{t("No document in this chapter yet.")}</p>
          )}
          {openChapters[chapter.id] &&
            chapter.documents?.map((doc) => {
              const isFinished = finished.has(doc.id);
              return (
                <div
                  key={doc.id}
                  className="mt-4 ms-2 sm:ms-6 border border-gray4 rounded-md flex flex-wrap gap-3 px-4 sm:px-8 py-4 justify-between items-center"
                >
                  <a
                    href={fileUrl(doc.file)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-4"
                  >
                    <img src={images.file} alt="" />
                    <span>
                      <span className="block text-gray">{t("Document")}</span>
                      <span className="block text-primary">{doc.title}</span>
                    </span>
                  </a>
                  <button
                    type="button"
                    onClick={() => toggleFinished(doc.id)}
                    aria-pressed={isFinished}
                    className={`flex justify-center h-8 items-center w-[140px] text-white text-sm rounded-md hover:opacity-[0.8] ${
                      isFinished ? "bg-[#57D9A3]" : "bg-gray"
                    }`}
                  >
                    {isFinished ? t("Finished") : t("Mark as finished")}
                  </button>
                </div>
              );
            })}
        </div>
      ))}
    </div>
  );
};

export default DocumentDetails;
