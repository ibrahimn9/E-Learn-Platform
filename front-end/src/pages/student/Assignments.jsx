import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { StudentSideBar, TeacherNav } from "../../components";
import assignment from "../../services/assignment";
import useCurrentUser from "../../hooks/useCurrentUser";

const formatDate = (value) => (value ? new Date(value).toLocaleString() : "No deadline");

/** Status label of one assignment for the student. */
const statusOf = (item) => {
  if (item.evaluation) return { label: `Evaluated: ${item.evaluation}`, tone: "text-green-700" };
  if (item.submitted) return { label: "Submitted", tone: "text-blueState" };
  if (item.deadlinePassed) return { label: "Missed", tone: "text-red-700" };
  return { label: "To do", tone: "text-orange-600" };
};

const Assignments = () => {
  const { user } = useCurrentUser();
  const id = user?.id;
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    assignment
      .getMyAssignments()
      .then((res) => !cancelled && setItems(res.data.data))
      .catch(
        (err) =>
          !cancelled && setError(err.response?.data?.message || "Assignments could not be loaded.")
      )
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="relative min-h-screen pb-10 bg-[#EFF5FF] w-full overflow-hidden">
      <StudentSideBar />
      <div className="relative sm:ml-[200px] md:ml-[260px]">
        <TeacherNav />
        <div className="px-2 md:px-6 py-6">
          <h1 className="text-2xl font-bold text-primary mb-6">My assignments</h1>
          {loading && (
            <p role="status" className="text-gray">
              Loading...
            </p>
          )}
          {error && (
            <p role="alert" className="px-4 py-2 rounded-md bg-red-100 text-red-800">
              {error}
            </p>
          )}
          {!loading && !error && !items.length && (
            <p className="text-gray">You have no assignment yet.</p>
          )}
          {!loading && items.length > 0 && (
            <div className="bg-white rounded-md shadow-sm overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-gray border-b border-gray4">
                  <tr>
                    <th className="p-3">Assignment</th>
                    <th className="p-3">Module</th>
                    <th className="p-3">Deadline</th>
                    <th className="p-3">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => {
                    const status = statusOf(item);
                    return (
                      <tr key={item.id} className="border-b border-gray4 last:border-0">
                        <td className="p-3">
                          <p className="font-medium text-primary">{item.name}</p>
                          {item.description && <p className="text-gray">{item.description}</p>}
                        </td>
                        <td className="p-3">
                          <Link
                            to={`/student/${id}/modules/${item.moduleId}`}
                            className="text-blueState hover:underline"
                          >
                            {item.moduleName}
                          </Link>
                        </td>
                        <td className="p-3">{formatDate(item.timeEnd)}</td>
                        <td className={`p-3 font-medium ${status.tone}`}>{status.label}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Assignments;
