import { useState } from "react";
import { useParams } from "react-router-dom";
import {
  MoocDetail,
  ResourceDetail,
  QuizDetail,
  AssignmentDetail,
  DocumentDetails,
  CourseOutline,
} from "../../components";
import { useModuleContent } from "../../queries";
import QueryState from "../../components/ui/QueryState";
import TabList from "../../components/ui/TabList";
import { panelId, tabId } from "../../components/ui/tabIds";

const TABS = [
  { id: "documents", label: "Documents" },
  { id: "moocs", label: "MOOCs" },
  { id: "quiz", label: "Quiz" },
  { id: "assignments", label: "Assignments" },
  { id: "resources", label: "Resources" },
];

const PREFIX = "module";

/** Student: one module, its content split into tabs. */
const Module = () => {
  const { moduleId: id } = useParams();
  const [selected, setSelected] = useState(TABS[0].id);
  const moduleQuery = useModuleContent(id);
  const moduleData = moduleQuery.data ?? null;

  return (
    <div className="py-6 xl:grid xl:grid-cols-[minmax(0,1fr)_260px] xl:gap-6 xl:items-start">
      <div>
        <h1 className="text-2xl font-bold text-primary mb-6">{moduleData?.name}</h1>
        <TabList
          tabs={TABS}
          selected={selected}
          onSelect={setSelected}
          label="Module content"
          prefix={PREFIX}
        />
        <div
          role="tabpanel"
          id={panelId(PREFIX, selected)}
          aria-labelledby={tabId(PREFIX, selected)}
          tabIndex={0}
          className="focus:outline-none"
        >
          <QueryState query={moduleQuery} errorText="This module could not be loaded.">
            {(content) => (
              <>
                {selected === "documents" && <DocumentDetails chapters={content.chapters} />}
                {selected === "moocs" && <MoocDetail moocs={content.moocs} />}
                {selected === "quiz" && <QuizDetail quiz={content.quiz} />}
                {selected === "assignments" && (
                  <AssignmentDetail assignments={content.assignments} />
                )}
                {selected === "resources" && <ResourceDetail resources={content.resources} />}
              </>
            )}
          </QueryState>
        </div>
      </div>
      <CourseOutline
        modules={moduleData ? [moduleData] : []}
        className="hidden xl:block sticky top-20"
      />
    </div>
  );
};

export default Module;
