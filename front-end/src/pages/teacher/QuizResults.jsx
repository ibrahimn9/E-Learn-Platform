import { TeacherSideBar, TeacherNav } from "../../components";
import { TableStatus } from "../../components/ui/QueryState";
import { useParams } from "react-router-dom";
import { useQuizResults } from "../../queries";

const QuizResults = () => {
  const { idQuiz } = useParams();
  const resultsQuery = useQuizResults(idQuiz);
  const studentsResults = resultsQuery.data ?? [];

  return (
    <div className="relative min-h-screen pb-10 bg-[#EFF5FF] w-full overflow-hidden">
      <TeacherSideBar />
      <div className="relative sm:ml-[200px] md:ml-[260px]">
        <TeacherNav />
        <div className="px-2 md:px-6 mt-4">
          <h1 className="text-2xl font-bold text-primary mb-4">Students results</h1>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] table-fixed border-collapse border border-transparent shadow-md rounded-md overflow-hidden bg-white">
              <thead>
                <tr>
                  <th className="w-1/4 p-2">Student Name</th>
                  <th className="w-1/4 p-2">Email Address</th>
                  <th className="w-1/4 p-2">Group</th>
                  <th className="w-1/4 p-2">Score</th>
                </tr>
              </thead>
              <tbody>
                {/* Table rows */}
                {studentsResults.map((st) => (
                  <tr key={st.studentId}>
                    <td className="p-4">{st.fullName}</td>
                    <td className="p-4">{st.email}</td>
                    <td className="p-4">{st.groupNumber}</td>
                    <td className="p-4 flex justify-center">{st.score}</td>
                  </tr>
                ))}
                <TableStatus
                  query={resultsQuery}
                  columns={4}
                  isEmpty={studentsResults.length === 0}
                  emptyText="No student has taken this quiz yet."
                />
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default QuizResults;
