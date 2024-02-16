import { TeacherNav, StudentSideBar } from "../../components";
import images from "../../constants/images";
import { useStudentModules } from "../../queries";
import QueryState, { EmptyState } from "../../components/ui/QueryState";
import { useNavigate } from "react-router-dom";
import useCurrentUser from "../../hooks/useCurrentUser";

const Home = () => {
  const { user } = useCurrentUser();
  const id = user?.id;

  const navigate = useNavigate();

  const modulesQuery = useStudentModules(id);

  return (
    <div className="h-auto pb-8 bg-[#EFF5FF]">
      <StudentSideBar />
      <div className="relative sm:ml-[200px] md:ml-[260px]">
        <TeacherNav />
        <div className="px-2 md:px-6">
          <div className="flex gap-2 mt-6">
            <div className="basis-[70%] flex-grow">
              <h1 className="text-2xl font-bold text-gray mb-4">My Courses</h1>

              <QueryState
                query={modulesQuery}
                empty={
                  <EmptyState
                    title="You are not enrolled in any module yet"
                    hint="Your modules appear here once your cohort is assigned to them."
                  />
                }
              >
                {(modules) => (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 ml-2">
                    {modules.map((module) => (
                      <div
                        key={module.id}
                        onClick={() => navigate(`/student/${id}/modules/${module.id}`)}
                        className="cursor-pointer p-4 bg-white rounded-md shadow-md"
                      >
                        <img src={images.mooc} className="w-full" alt="mooc" />
                        <p className="pt-4 pb-2 font-medium text-primary text-center">
                          {module.name}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </QueryState>
            </div>
            <div className="hidden lg:block basis-[28%]" />
          </div>
        </div>
      </div>
    </div>
  );
};

export default Home;
