import { useState } from "react";
import { useParams } from "react-router-dom";
import {
  TeacherNav,
  MoocDetail,
  ResourceDetail,
  QuizDetail,
  AssignmentDetail,
  CourseSideBar,
  DocumentDetails,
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
    <div className="relative min-h-screen pb-10 bg-[#EFF5FF] w-full overflow-hidden">
      <CourseSideBar modules={moduleData ? [moduleData] : []} />
      <div className="relative sm:ml-[200px] md:ml-[260px]">
        <TeacherNav />
        <main className="px-2 md:px-6 py-6">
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
        </main>
      </div>
    </div>
  );
};

export default Module;
