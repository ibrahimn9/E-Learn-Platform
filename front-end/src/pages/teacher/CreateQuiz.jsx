import { useTranslation } from "react-i18next";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import QueryState, { EmptyState } from "../../components/ui/QueryState";
import Button from "../../components/ui/Button";
import AddItemCard from "../../components/teacher/AddItemCard";
import AddQuizModal from "../../components/teacher/AddQuizModal";
import QuizQuestionsModal from "../../components/teacher/QuizQuestionsModal";
import { keys, useTeacherModules } from "../../queries";
import useCurrentUser from "../../hooks/useCurrentUser";
import { formatDate } from "../../utils/datetime";

/** Teacher: the quizzes of each module; the editor creates quizzes and questions. */
const CreateQuiz = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useCurrentUser();
  const modulesQuery = useTeacherModules(user?.id, "quiz");
  const [addingTo, setAddingTo] = useState(null); // module id
  const [consulting, setConsulting] = useState(null); // { quiz, canEdit }

  return (
    <>
      <div>
        <QueryState
          query={modulesQuery}
          empty={
            <EmptyState
              title={t("You are not assigned to any module yet")}
              hint={t("Modules are created by the administrator, who also chooses their teachers.")}
            />
          }
        >
          {(modules) =>
            modules.map((module) => {
              const isEditor = user?.id === module.editorId;
              return (
                <section key={module.id} className="mt-6 mb-[100px]">
                  <h1 className="text-2xl font-bold text-primary mb-4">{module.name}</h1>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 ms-2">
                    {module.quiz.map((quiz) => (
                      <article
                        key={quiz.id}
                        className="p-4 bg-surface rounded-md shadow-md flex flex-col justify-between"
                      >
                        <h2 className="pt-2 font-medium text-xl">{quiz.quizName}</h2>
                        <div className="py-2 flex w-full items-center justify-between text-gray text-sm">
                          <p>{t("Deadline: {{date}}", { date: formatDate(quiz.timeEnd) })}</p>
                          <p>
                            {t("Duration: {{minutes}} min", { minutes: Math.floor(quiz.duration) })}
                          </p>
                        </div>
                        <div className="flex justify-between items-center gap-3">
                          <Button
                            className="flex-1 text-sm"
                            onClick={() => setConsulting({ quiz, canEdit: isEditor })}
                          >
                            {t("Questions")}
                          </Button>
                          <Button
                            variant="secondary"
                            className="flex-1 text-sm"
                            onClick={() => navigate(`${quiz.id}`)}
                          >
                            {t("Student results")}
                          </Button>
                        </div>
                      </article>
                    ))}
                    {isEditor && (
                      <AddItemCard
                        label={t("Create a quiz")}
                        onClick={() => setAddingTo(module.id)}
                      />
                    )}
                    {!isEditor && !module.quiz.length && (
                      <p className="text-gray">{t("No quiz in this module yet.")}</p>
                    )}
                  </div>
                </section>
              );
            })
          }
        </QueryState>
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
    </>
  );
};

export default CreateQuiz;
