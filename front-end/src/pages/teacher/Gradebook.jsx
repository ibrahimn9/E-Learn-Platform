import { useTranslation } from "react-i18next";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import { MdDownload } from "react-icons/md";
import { useGradebook, useTeacherModules } from "../../queries";
import QueryState, { EmptyState, TableStatus } from "../../components/ui/QueryState";
import useCurrentUser from "../../hooks/useCurrentUser";
import gradebook from "../../services/gradebook";

const cell = "px-3 py-2 text-center whitespace-nowrap";

/** A mark as "7.5", or a dash when there is none yet. */
const Mark = ({ value }) => {
  const { t } = useTranslation();
  return value === null || value === undefined ? (
    <span className="text-gray" aria-label={t("No mark")}>
      –
    </span>
  ) : (
    <>{value}</>
  );
};

/** The table of one module: a row per student, a column per quiz and assignment. */
const GradebookTable = ({ moduleId }) => {
  const { t } = useTranslation();
  const query = useGradebook(moduleId);
  const book = query.data;
  const columns = 3 + (book?.quizzes.length ?? 0) + (book?.assignments.length ?? 0);

  return (
    <>
      {book && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-gray">
            {[
              t("{{count}} students", { count: book.students.length }),
              t("{{count}} quizzes", { count: book.quizzes.length }),
              t("{{count}} assignments", { count: book.assignments.length }),
            ].join(" · ")}
            . {t("The average (out of 20) counts the quizzes taken and the assignments graded.")}
          </p>
          <a
            href={gradebook.csvUrl(moduleId)}
            download
            className="inline-flex items-center gap-2 rounded-md bg-blueState px-4 py-2 text-white hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <MdDownload aria-hidden="true" /> {t("Download CSV")}
          </a>
        </div>
      )}
      <div className="overflow-x-auto rounded-md bg-surface shadow-md">
        <table className="w-full text-sm">
          <caption className="sr-only">
            {book ? t("Gradebook of {{name}}", { name: book.module.name }) : t("Gradebook")}
          </caption>
          <thead className="border-b border-gray4 text-gray">
            <tr>
              <th scope="col" className="sticky start-0 bg-surface px-3 py-2 text-start">
                {t("Student")}
              </th>
              <th scope="col" className={cell}>
                {t("Group")}
              </th>
              {book?.quizzes.map((quiz) => (
                <th key={`q${quiz.id}`} scope="col" className={cell}>
                  <span className="block font-medium text-primary">{quiz.name}</span>
                  <span className="block text-xs">
                    {t("Quiz, /{{total}}", { total: quiz.total })}
                  </span>
                </th>
              ))}
              {book?.assignments.map((assignment) => (
                <th key={`a${assignment.id}`} scope="col" className={cell}>
                  <span className="block font-medium text-primary">{assignment.name}</span>
                  <span className="block text-xs">
                    {t("Assignment, /{{total}}", { total: assignment.maxGrade })}
                  </span>
                </th>
              ))}
              <th scope="col" className={cell}>
                {t("Average /20")}
              </th>
            </tr>
          </thead>
          <tbody>
            {book?.students.map((student) => (
              <tr key={student.id} className="border-b border-gray4 last:border-0">
                <th
                  scope="row"
                  className="sticky start-0 bg-surface px-3 py-2 text-start font-normal"
                >
                  <span className="block font-medium text-primary">{student.fullName}</span>
                  <span className="block text-xs text-gray">{student.email}</span>
                </th>
                <td className={cell}>{student.groupNumber}</td>
                {book.quizzes.map((quiz) => (
                  <td key={`q${quiz.id}`} className={cell}>
                    <Mark value={student.quizzes[quiz.id]} />
                  </td>
                ))}
                {book.assignments.map((assignment) => (
                  <td key={`a${assignment.id}`} className={cell}>
                    <Mark value={student.assignments[assignment.id]} />
                  </td>
                ))}
                <td className={`${cell} font-medium text-primary`}>
                  <Mark value={student.average} />
                </td>
              </tr>
            ))}
            <TableStatus
              query={query}
              columns={columns}
              isEmpty={book?.students.length === 0}
              emptyText={t("No cohort takes this module yet.")}
            />
          </tbody>
        </table>
      </div>
    </>
  );
};

/** Teacher: the marks of the students of one of their modules, to read or download. */
const Gradebook = () => {
  const { t } = useTranslation();
  const { moduleId } = useParams();
  const navigate = useNavigate();
  const { user } = useCurrentUser();
  const modulesQuery = useTeacherModules(user?.id);
  const base = `/teacher/${user?.id}/gradebook`;

  return (
    <div className="py-6">
      <h1 className="mb-4 text-2xl font-bold text-primary">{t("Gradebook")}</h1>
      <QueryState
        query={modulesQuery}
        empty={
          <EmptyState
            title={t("You are not assigned to any module yet")}
            hint={t("Modules are created by the administrator, who also chooses their teachers.")}
          />
        }
      >
        {(modules) => {
          // the first module when none, or one the teacher does not teach, is in the URL
          if (!modules.some((module) => String(module.id) === moduleId)) {
            return <Navigate to={`${base}/${modules[0].id}`} replace />;
          }
          return (
            <>
              <label className="mb-4 flex flex-wrap items-center gap-2 text-primary">
                <span className="font-medium">{t("Module")}</span>
                <select
                  value={moduleId}
                  onChange={(event) => navigate(`${base}/${event.target.value}`)}
                  className="rounded-md border border-gray4 bg-surface px-3 py-2"
                >
                  {modules.map((module) => (
                    <option key={module.id} value={module.id}>
                      {module.name}
                    </option>
                  ))}
                </select>
              </label>
              <GradebookTable moduleId={moduleId} />
            </>
          );
        }}
      </QueryState>
    </div>
  );
};

export default Gradebook;
