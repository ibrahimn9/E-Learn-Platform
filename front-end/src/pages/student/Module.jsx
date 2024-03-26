import { useTranslation } from "react-i18next";
import { Navigate, useParams } from "react-router-dom";
import MoocDetail from "../../components/MoocDetail";
import ResourceDetail from "../../components/ResourceDetail";
import QuizDetail from "../../components/QuizDetail";
import AssignmentDetail from "../../components/AssignmentDetail";
import DocumentDetails from "../../components/DocumentDetails";
import CourseOutline from "../../components/CourseOutline";
import { useModuleContent, useModuleProgress } from "../../queries";
import ProgressBar from "../../components/ui/ProgressBar";
import QueryState from "../../components/ui/QueryState";
import TabLinks from "../../components/ui/TabLinks";

// each tab is a page: /student/:id/modules/:moduleId[/<path>]
const TABS = [
  { path: "", label: "Documents" },
  { path: "moocs", label: "MOOCs" },
  { path: "quiz", label: "Quiz" },
  { path: "assignments", label: "Assignments" },
  { path: "resources", label: "Resources" },
];

/** Student: one module, its content split into tabs that have their own URL. */
const Module = () => {
  const { t } = useTranslation();
  const { id, moduleId, tab = "" } = useParams();
  const moduleQuery = useModuleContent(moduleId);
  const moduleData = moduleQuery.data ?? null;
  const progress = useModuleProgress(moduleId).data;
  const summary = progress?.summary;
  const base = `/student/${id}/modules/${moduleId}`;

  // an unknown tab in the URL falls back to the module's first page
  if (!TABS.some((item) => item.path === tab)) return <Navigate to={base} replace />;

  return (
    <div className="py-6 xl:grid xl:grid-cols-[minmax(0,1fr)_260px] xl:gap-6 xl:items-start">
      <div>
        <h1 className="text-2xl font-bold text-primary mb-2">{moduleData?.name}</h1>
        {summary?.total > 0 ? (
          <ProgressBar
            className="mb-6 max-w-md"
            label={t("{{finished}} of {{total}} documents and videos finished", {
              finished: summary.finished,
              total: summary.total,
            })}
            percent={summary.percent}
          />
        ) : (
          <div className="mb-4" />
        )}
        <TabLinks
          label={t("Module content")}
          tabs={TABS.map((item) => ({
            label: t(item.label),
            to: item.path ? `${base}/${item.path}` : base,
          }))}
        />
        <QueryState query={moduleQuery} errorText={t("This module could not be loaded.")}>
          {(content) => (
            <>
              {tab === "" && <DocumentDetails chapters={content.chapters} />}
              {tab === "moocs" && <MoocDetail moocs={content.moocs} />}
              {tab === "quiz" && <QuizDetail quiz={content.quiz} />}
              {tab === "assignments" && <AssignmentDetail assignments={content.assignments} />}
              {tab === "resources" && <ResourceDetail resources={content.resources} />}
            </>
          )}
        </QueryState>
      </div>
      <CourseOutline
        modules={moduleData ? [moduleData] : []}
        finished={progress?.documents}
        className="hidden xl:block sticky top-20"
      />
    </div>
  );
};

export default Module;
