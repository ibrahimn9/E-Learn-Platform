import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { CiSquarePlus } from "react-icons/ci";
import images from "../../constants/images";
import useCurrentUser from "../../hooks/useCurrentUser";
import TeacherStats from "../../components/teacher/TeacherStats";

const focusRing = "focus:outline-none focus-visible:ring-2 focus-visible:ring-blueState";
// looks like a button, but the whole card is the link
const fakeButton =
  "inline-flex justify-center px-3 py-1 bg-blueState border border-blueState text-white rounded-md font-semibold group-hover:opacity-[0.8]";

/** Teacher dashboard: their figures, then shortcuts to each kind of content. */
const Home = () => {
  const { t } = useTranslation();
  const { user } = useCurrentUser();
  const base = `/teacher/${user?.id}`;

  return (
    <>
      <div className="mt-6 lg:max-w-[80%]">
        <h1 className="text-3xl font-bold text-primary mb-6">{t("Teacher Dashboard")}</h1>
        <TeacherStats teacherId={user?.id} base={base} />

        <section className="mt-10" aria-labelledby="materials-heading">
          <h2 id="materials-heading" className="text-gray font-medium">
            {t("Upload Course Materials")}
          </h2>
          <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-6">
            {[
              { to: `${base}/course-management`, image: images.shape, label: "Add a chapter" },
              { to: `${base}/mooc-management`, image: images.addVideo, label: "Add a MOOC" },
            ].map((card) => (
              <Link
                key={card.to}
                to={card.to}
                className={`group bg-surface text-primary rounded-[3px] overflow-hidden left-border flex p-4 md:justify-center items-center gap-10 ${focusRing}`}
              >
                <img src={card.image} alt="" />
                <span className="flex flex-col items-center gap-2">
                  {t(card.label)}
                  <span className={fakeButton} aria-hidden="true">
                    {t("Upload")}
                  </span>
                </span>
              </Link>
            ))}
          </div>
        </section>

        <section className="mt-10" aria-labelledby="resources-heading">
          <h2 id="resources-heading" className="text-gray font-medium">
            {t("Insert Resources")}
          </h2>
          <Link
            to={`${base}/resource-management`}
            className={`group mt-3 bg-surface rounded-md flex px-10 py-3 items-center justify-between ${focusRing}`}
          >
            <span className="flex items-center gap-4 text-primary text-lg">
              <CiSquarePlus className="text-[28px]" aria-hidden="true" />
              {t("Add a resource")}
            </span>
            <span className={`${fakeButton} w-20`} aria-hidden="true">
              {t("Insert")}
            </span>
          </Link>
        </section>

        <section className="mt-10" aria-labelledby="activities-heading">
          <h2 id="activities-heading" className="text-gray font-medium">
            {t("Insert Learning Activities")}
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
                className={`group bg-surface text-primary rounded-[3px] overflow-hidden top-border flex flex-col items-start gap-4 p-4 ${focusRing}`}
              >
                {t(card.label)}
                <span className="text-gray text-sm">{t(card.hint)}</span>
                <span className={`${fakeButton} w-[120px] py-2`} aria-hidden="true">
                  {t("Create")}
                </span>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </>
  );
};

export default Home;
