import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { TeacherSideBar, TeacherNav } from "../../components";
import QueryState, { EmptyState } from "../../components/ui/QueryState";
import Button from "../../components/ui/Button";
import AddItemCard from "../../components/teacher/AddItemCard";
import AddQuizModal from "../../components/teacher/AddQuizModal";
import QuizQuestionsModal from "../../components/teacher/QuizQuestionsModal";
import { keys, useTeacherModules } from "../../queries";
import useCurrentUser from "../../hooks/useCurrentUser";

/** Teacher: the quizzes of each module; the editor creates quizzes and questions. */
const CreateQuiz = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useCurrentUser();
  const modulesQuery = useTeacherModules(user?.id, "quiz");
  const [addingTo, setAddingTo] = useState(null); // module id
  const [consulting, setConsulting] = useState(null); // { quiz, canEdit }

  return (
    <div className="relative min-h-screen pb-10 bg-[#EFF5FF] w-full overflow-hidden">
      <TeacherSideBar />
      <div className="relative sm:ml-[200px] md:ml-[260px]">
        <TeacherNav />
        <main className="px-2 md:px-6">
          <QueryState
            query={modulesQuery}
            empty={
              <EmptyState
                title="You are not assigned to any module yet"
                hint="Modules are created by the administrator, who also chooses their teachers."
              />
            }
          >
            {(modules) =>
              modules.map((module) => {
                const isEditor = user?.id === module.editorId;
                return (
                  <section key={module.id} className="mt-6 mb-[100px]">
                    <h1 className="text-2xl font-bold text-primary mb-4">{module.name}</h1>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 ml-2">
                      {module.quiz.map((quiz) => (
                        <article
                          key={quiz.id}
                          className="p-4 bg-white rounded-md shadow-md flex flex-col justify-between"
                        >
                          <h2 className="pt-2 font-medium text-xl">{quiz.quizName}</h2>
                          <div className="py-2 flex w-full items-center justify-between text-gray text-sm">
                            <p>Deadline: {new Date(quiz.timeEnd).toLocaleDateString()}</p>
                            <p>Duration: {Math.floor(quiz.duration)} min</p>
                          </div>
                          <div className="flex justify-between items-center gap-3">
                            <Button
                              className="flex-1 text-sm"
                              onClick={() => setConsulting({ quiz, canEdit: isEditor })}
                            >
                              Questions
                            </Button>
                            <Button
                              variant="secondary"
                              className="flex-1 text-sm"
                              onClick={() => navigate(`${quiz.id}`)}
                            >
                              Student results
                            </Button>
                          </div>
                        </article>
                      ))}
                      {isEditor && (
                        <AddItemCard label="Create a quiz" onClick={() => setAddingTo(module.id)} />
                      )}
                      {!isEditor && !module.quiz.length && (
                        <p className="text-gray">No quiz in this module yet.</p>
                      )}
                    </div>
                  </section>
                );
              })
            }
          </QueryState>
        </main>
      </div>
      {addingTo && (
        <AddQuizModal
          moduleId={addingTo}
          onClose={() => setAddingTo(null)}
          onCreated={() => queryClient.invalidateQueries({ queryKey: keys.teacherModules.all })}
        />
      )}
      {consulting && (
        <QuizQuestionsModal
          quiz={consulting.quiz}
          canEdit={consulting.canEdit}
          onClose={() => setConsulting(null)}
        />
      )}
    </div>
  );
};

export default CreateQuiz;
