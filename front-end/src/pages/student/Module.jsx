import { useState } from "react";
import {
  TeacherNav,
  MoocDetail,
  ResourceDetail,
  QuizDetail,
  AssignmentDetail,
} from "../../components";
import { useParams } from "react-router-dom";
import { CourseSideBar, DocumentDetails } from "../../components";
import { useModuleContent } from "../../queries";

const TABS = ["Documents page", "MOOC", "Quiz", "Assignment", "Resources"];

const Module = () => {
  const { moduleId: id } = useParams();
  const [selectedItem, setSelectedItem] = useState(TABS[0]);
  const moduleQuery = useModuleContent(id);
  const moduleData = moduleQuery.data ?? null;
  const loading = moduleQuery.isPending;
  const error = moduleQuery.error
    ? moduleQuery.error.response?.data?.message || "This module could not be loaded."
    : "";

  return (
    <div className="relative min-h-screen pb-10 bg-[#EFF5FF] w-full overflow-hidden">
      <CourseSideBar modules={moduleData ? [moduleData] : []} />
      <div className="relative sm:ml-[200px] md:ml-[260px]">
        <TeacherNav />
        <div className="px-2 md:px-6">
          <div className="py-6">
            <h1 className="text-2xl font-bold text-primary mb-6">{moduleData?.name}</h1>
            <div className="flex justify-between lg:justify-around  border-gray4 border-b-[3px] w-full">
              {TABS.map((item) => (
                <div
                  key={item}
                  onClick={() => setSelectedItem(item)}
                  className={`${
                    selectedItem === item
                      ? "text-blueState border-b-[4px] border-blueState pb-2 mb-[-3px]"
                      : "text-gray"
                  } cursor-pointer font-medium text-center`}
                >
                  {item}
                </div>
              ))}
            </div>
            {loading && (
              <p className="mt-10 text-center text-gray" role="status">
                Loading the module...
              </p>
            )}
            {!loading && error && (
              <p className="mt-10 text-center text-red-600" role="alert">
                {error}
              </p>
            )}
            {!loading && moduleData && (
              <>
                {selectedItem === "Documents page" && (
                  <DocumentDetails chapters={moduleData.chapters} />
                )}
                {selectedItem === "MOOC" && <MoocDetail moocs={moduleData.moocs} />}
                {selectedItem === "Resources" && (
                  <ResourceDetail resources={moduleData.resources} />
                )}
                {selectedItem === "Quiz" && <QuizDetail quiz={moduleData.quiz} />}
                {selectedItem === "Assignment" && (
                  <AssignmentDetail assignments={moduleData.assignments} />
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Module;
