import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { TeacherSideBar, TeacherNav } from "../../components";
import { TableStatus } from "../../components/ui/QueryState";
import { keys, useSubmissions } from "../../queries";
import { useParams } from "react-router-dom";
import { fileUrl } from "../../services/http";
import EvaluateModal from "../../components/teacher/EvaluateModal";
import { evaluationLabel } from "../../forms/schemas";

const AssignmentAnswers = () => {
  const { idAssignment } = useParams();
  const queryClient = useQueryClient();
  const answersQuery = useSubmissions(idAssignment);
  const answers = answersQuery.data ?? [];
  const [evaluating, setEvaluating] = useState(null); // a submission

  return (
    <div className="relative min-h-screen pb-10 bg-[#EFF5FF] w-full overflow-hidden">
      <TeacherSideBar />
      <div className="relative sm:ml-[200px] md:ml-[260px]">
        <TeacherNav />
        <div className="px-2 md:px-6 mt-4">
          <h1 className="text-2xl font-bold text-primary mb-4">Students Answers</h1>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] table-fixed border-collapse border border-transparent shadow-md rounded-md overflow-hidden bg-white">
              <thead>
                <tr>
                  <th className="w-1/4 p-2">Student Name</th>
                  <th className="w-1/4 p-2">Email Address</th>
                  <th className="w-1/4 p-2">Group</th>
                  <th className="w-1/4 p-2">Attachment</th>
                  <th className="w-1/4 p-2">Evaluation</th>
                </tr>
              </thead>
              <tbody>
                {/* Table rows */}
                {answers.map((st) => (
                  <tr key={st.id}>
                    <td className="p-4">{st.fullName}</td>
                    <td className="p-4">{st.email}</td>
                    <td className="p-4">{st.groupNumber}</td>
                    <td className="p-4">
                      <a
                        href={fileUrl(st.submitLink)}
                        target="_blank"
                        rel="noreferrer"
                        className="py-1 px-4 border border-gray rounded-md"
                      >
                        Consult
                      </a>
                    </td>
                    <td className="p-4">
                      <button
                        type="button"
                        className="py-1 px-4 bg-gray5 text-primary font-medium rounded-md hover:bg-gray4"
                        onClick={() => setEvaluating(st)}
                        aria-label={`Evaluate ${st.fullName}`}
                      >
                        {st.status ? `${evaluationLabel(st.status)} · change` : "Evaluate"}
                      </button>
                    </td>
                  </tr>
                ))}
                <TableStatus
                  query={answersQuery}
                  columns={5}
                  isEmpty={answers.length === 0}
                  emptyText="No student has handed in work for this assignment yet."
                />
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {evaluating && (
        <EvaluateModal
          assignmentId={idAssignment}
          submission={evaluating}
          onClose={() => setEvaluating(null)}
          onSaved={() =>
            queryClient.invalidateQueries({ queryKey: keys.submissions(idAssignment) })
          }
        />
      )}
    </div>
  );
};

export default AssignmentAnswers;
