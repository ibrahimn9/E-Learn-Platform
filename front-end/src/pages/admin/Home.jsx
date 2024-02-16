import { Link } from "react-router-dom";
import Dashboard from "./Dashboard";
import images from "../../constants/images";
import { AdminNav } from "../../components";
import useCurrentUser from "../../hooks/useCurrentUser";
import { useUsers } from "../../queries";

const SECTIONS = [
  {
    path: "manage-teachers",
    title: "Manage teachers",
    hint: "Add them one by one or import a CSV",
  },
  {
    path: "manage-students",
    title: "Manage students",
    hint: "Add them one by one or import a CSV",
  },
  { path: "manage-cohorts", title: "Manage cohorts", hint: "Create groups and assign teachers" },
  {
    path: "manage-modules",
    title: "Manage modules",
    hint: "Create modules, pick editors and teachers",
  },
];

/** Admin dashboard: figures, then a link to each management page. */
const Home = () => {
  const { user } = useCurrentUser();
  const users = useUsers().data ?? [];

  return (
    <div className="h-auto bg-[#EFF5FF]">
      <AdminNav />
      <main>
        <Dashboard users={users} />
        <section className="max-w-7xl mx-auto mt-10 px-4 py-8" aria-labelledby="manage-heading">
          <h1 id="manage-heading" className="text-3xl font-bold text-primary mb-4">
            Manage Users, Cohorts & Modules
          </h1>
          <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 w-full pt-6 border-t-[2px] border-gray5">
            {SECTIONS.map((section) => (
              <li key={section.path}>
                <Link
                  to={`/admin/${user?.id}/${section.path}`}
                  className="h-full bg-white rounded-md px-6 py-4 border border-[#D8D8D8] flex gap-6 items-center hover:border-blueState focus:outline-none focus-visible:ring-2 focus-visible:ring-blueState"
                >
                  <img src={images.addIcon} alt="" />
                  <span>
                    <span className="block text-blueState font-semibold text-lg">
                      {section.title}
                    </span>
                    <span className="block text-primary text-sm">{section.hint}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </div>
  );
};

export default Home;
