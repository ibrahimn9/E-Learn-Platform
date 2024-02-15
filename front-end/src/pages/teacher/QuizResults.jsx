import { useCallback, useState, useEffect } from "react";
import { TeacherSideBar, TeacherNav } from "../../components";
import { useParams } from "react-router-dom";
import result from "../../services/result";

const QuizResults = () => {
  const { idQuiz } = useParams();
  const [studentsResults, setStudentsResults] = useState([]);

  const fetchResults = useCallback(async () => {
    const res = await result.getPassedStudents(idQuiz);
    setStudentsResults(res.data.data);
  }, [idQuiz]);

  useEffect(() => {
    fetchResults();
  }, [fetchResults]);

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
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default QuizResults;
