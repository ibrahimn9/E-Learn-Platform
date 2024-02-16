import { Navigate, useParams } from "react-router-dom";
import MoocDetail from "../../components/MoocDetail";
import ResourceDetail from "../../components/ResourceDetail";
import QuizDetail from "../../components/QuizDetail";
import AssignmentDetail from "../../components/AssignmentDetail";
import DocumentDetails from "../../components/DocumentDetails";
import CourseOutline from "../../components/CourseOutline";
import { useModuleContent } from "../../queries";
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
  const { id, moduleId, tab = "" } = useParams();
  const moduleQuery = useModuleContent(moduleId);
  const moduleData = moduleQuery.data ?? null;
  const base = `/student/${id}/modules/${moduleId}`;

  // an unknown tab in the URL falls back to the module's first page
  if (!TABS.some((item) => item.path === tab)) return <Navigate to={base} replace />;

  return (
    <div className="py-6 xl:grid xl:grid-cols-[minmax(0,1fr)_260px] xl:gap-6 xl:items-start">
      <div>
        <h1 className="text-2xl font-bold text-primary mb-6">{moduleData?.name}</h1>
        <TabLinks
          label="Module content"
          tabs={TABS.map((item) => ({
            label: item.label,
            to: item.path ? `${base}/${item.path}` : base,
          }))}
        />
        <QueryState query={moduleQuery} errorText="This module could not be loaded.">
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
        className="hidden xl:block sticky top-20"
      />
    </div>
  );
};

export default Module;
