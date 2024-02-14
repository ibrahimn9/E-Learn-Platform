import React, { useEffect, useState } from "react";
import {
  TeacherNav,
  StudentSideBar,
  MoocDetail,
  ResourceDetail,
  QuizDetail,
  AssignmentDetail,
} from "../../components";
import teacher from "../../services/teacher";
import { useParams } from "react-router-dom";
import { CourseSideBar, DocumentDetails } from "../../components";
import moduleService from "../../services/module";
import mooc from "../../services/mooc";
import resource from "../../services/resource";
import quiz from "../../services/quiz";
import assignment from "../../services/assignment";

const TABS = ["Documents page", "MOOC", "Quiz", "Assignment", "Resources"];

const Module = () => {
  const { moduleId: id } = useParams();
  const [moduleData, setModuleData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedItem, setSelectedItem] = useState(TABS[0]);

  useEffect(() => {
    let cancelled = false;
    const fetchModule = async () => {
      setLoading(true);
      setError("");
      try {
        // the six requests are independent: run them in parallel
        const [moduleRes, moocsRes, chaptersRes, resourcesRes, quizRes, assignmentRes] =
          await Promise.all([
            moduleService.getModuleById(id),
            mooc.getMoocsByModule(id),
            teacher.getChaptersByModuleId(id),
            resource.getResourcesByModule(id),
            quiz.getQuizByModule(id),
            assignment.getStudentAssignments(id),
          ]);
        if (cancelled) return;
        setModuleData({
          ...moduleRes.data.data,
          moocs: moocsRes.data.data ?? [],
          chapters: chaptersRes.data.data ?? [],
          resources: resourcesRes.data.data ?? [],
          quiz: quizRes.data.data ?? [],
          assignments: assignmentRes.data.data ?? [],
        });
      } catch (err) {
        if (!cancelled) {
          setError(err.response?.data?.message || "This module could not be loaded.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    fetchModule();
    return () => {
      cancelled = true;
    };
  }, [id]);

  return (
    <div className="relative min-h-screen pb-10 bg-[#EFF5FF] w-full overflow-hidden">
      <CourseSideBar modules={moduleData ? [moduleData] : []} />
      <div className="relative sm:ml-[200px] md:ml-[260px]">
        <TeacherNav />
        <div className="px-2 md:px-6">
          <div className="py-6">
            <h1 className="text-2xl font-bold text-primary mb-6">
              {moduleData?.name}
            </h1>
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
