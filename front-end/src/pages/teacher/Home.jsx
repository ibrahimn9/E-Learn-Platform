import { Link } from "react-router-dom";
import { CiSquarePlus } from "react-icons/ci";
import { TeacherSideBar, TeacherNav } from "../../components";
import images from "../../constants/images";
import useCurrentUser from "../../hooks/useCurrentUser";

const focusRing = "focus:outline-none focus-visible:ring-2 focus-visible:ring-blueState";
// looks like a button, but the whole card is the link
const fakeButton =
  "inline-flex justify-center px-3 py-1 bg-blueState border border-blueState text-white rounded-md font-semibold group-hover:opacity-[0.8]";

/** Teacher dashboard: shortcuts to each kind of content. */
const Home = () => {
  const { user } = useCurrentUser();
  const base = `/teacher/${user?.id}`;

  return (
    <div className="relative pb-10 bg-[#EFF5FF] w-full overflow-hidden min-h-screen">
      <TeacherSideBar />
      <div className="relative sm:ml-[200px] md:ml-[260px]">
        <TeacherNav />
        <main className="px-2 md:px-6 mt-6 lg:max-w-[70%]">
          <h1 className="text-3xl font-bold text-primary mb-4">Teacher Dashboard</h1>

          <section className="mt-10" aria-labelledby="materials-heading">
            <h2 id="materials-heading" className="text-gray font-medium">
              Upload Course Materials
            </h2>
            <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-6">
              {[
                { to: `${base}/course-management`, image: images.shape, label: "Add a chapter" },
                { to: `${base}/mooc-management`, image: images.addVideo, label: "Add a MOOC" },
              ].map((card) => (
                <Link
                  key={card.to}
                  to={card.to}
                  className={`group bg-white text-primary rounded-[3px] overflow-hidden left-border flex p-4 md:justify-center items-center gap-10 ${focusRing}`}
                >
                  <img src={card.image} alt="" />
                  <span className="flex flex-col items-center gap-2">
                    {card.label}
                    <span className={fakeButton} aria-hidden="true">
                      Upload
                    </span>
                  </span>
                </Link>
              ))}
            </div>
          </section>

          <section className="mt-10" aria-labelledby="resources-heading">
            <h2 id="resources-heading" className="text-gray font-medium">
              Insert Resources
            </h2>
            <Link
              to={`${base}/resource-management`}
              className={`group mt-3 bg-white rounded-md flex px-10 py-3 items-center justify-between ${focusRing}`}
            >
              <span className="flex items-center gap-4 text-primary text-lg">
                <CiSquarePlus className="text-[28px]" aria-hidden="true" />
                Add a resource
              </span>
              <span className={`${fakeButton} w-20`} aria-hidden="true">
                Insert
              </span>
            </Link>
          </section>

          <section className="mt-10" aria-labelledby="activities-heading">
            <h2 id="activities-heading" className="text-gray font-medium">
              Insert Learning Activities
            </h2>
            <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-6">
              {[
                {
                  to: `${base}/quiz-management`,
                  label: "Add a quiz",
                  hint: "Create a small quiz for your students to evaluate their understanding.",
                },
                {
                  to: `${base}/assignment-management`,
                  label: "Add an assignment",
                  hint: "Create an assignment for your students to complete remotely.",
                },
              ].map((card) => (
                <Link
                  key={card.to}
                  to={card.to}
                  className={`group bg-white text-primary rounded-[3px] overflow-hidden top-border flex flex-col items-start gap-4 p-4 ${focusRing}`}
                >
                  {card.label}
                  <span className="text-gray text-sm">{card.hint}</span>
                  <span className={`${fakeButton} w-[120px] py-2`} aria-hidden="true">
                    Create
                  </span>
                </Link>
              ))}
            </div>
          </section>
        </main>
      </div>
    </div>
  );
};

export default Home;
