import { Link, Navigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { FaArrowRight, FaChalkboardTeacher } from "react-icons/fa";
import {
  MdGrading,
  MdManageHistory,
  MdNotificationsActive,
  MdOndemandVideo,
  MdQuiz,
  MdSchool,
  MdSearch,
  MdSupervisorAccount,
} from "react-icons/md";
import images from "../constants/images";
import { useStateContext } from "../context/StateContext";
import ThemeToggle from "../components/ui/ThemeToggle";
import LanguageSelect from "../components/ui/LanguageSelect";

const ROLES = [
  {
    Icon: MdSchool,
    title: "Students",
    points: [
      "Every module of their group, chapter by chapter",
      "Videos that resume where they stopped",
      "Quizzes and homework with their deadlines",
      "Their marks and the teacher's feedback",
    ],
  },
  {
    Icon: FaChalkboardTeacher,
    title: "Teachers",
    points: [
      "Chapters, documents, videos and resources",
      "Quizzes with four kinds of question and a question bank",
      "Homework graded with written feedback",
      "A gradebook per module, downloadable as CSV",
    ],
  },
  {
    Icon: MdSupervisorAccount,
    title: "Administrators",
    points: [
      "Accounts added one by one or imported from CSV",
      "Classes, groups and the teachers of each module",
      "Figures on accounts, content and weekly activity",
      "An activity log of every change",
    ],
  },
];

const FEATURES = [
  {
    Icon: MdOndemandVideo,
    title: "Video lessons",
    text: "Uploads are converted for every browser; each student's progress is kept, and a video counts as watched at 90%.",
  },
  {
    Icon: MdQuiz,
    title: "Fair quizzes",
    text: "Time windows, one attempt, questions and options shuffled for each student, answers reviewed after the deadline.",
  },
  {
    Icon: MdGrading,
    title: "Grades in one place",
    text: "Quiz scores and homework grades add up to an average out of 20 for each student of the module.",
  },
  {
    Icon: MdNotificationsActive,
    title: "Nothing missed",
    text: "Students hear about a new quiz, new homework or a grade in the app and by email.",
  },
  {
    Icon: MdSearch,
    title: "Find anything",
    text: "One search box across the modules, documents and videos each user can open.",
  },
  {
    Icon: MdManageHistory,
    title: "Accountable",
    text: "Who added, changed or deleted an account, a group or a module, and when.",
  },
];

const STEPS = [
  {
    title: "The school adds you",
    text: "An administrator creates your account or imports your class: there is no sign-up form.",
  },
  {
    title: "You choose a password",
    text: "The invitation email links to a page where you set it and confirm your address.",
  },
  {
    title: "Your modules are waiting",
    text: "Students see the modules of their group; teachers see the modules they teach.",
  },
];

const signInClass =
  "inline-flex items-center gap-2 rounded-md bg-blueState px-5 py-2.5 font-semibold text-white hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-blueState focus-visible:ring-offset-2";

/** A glimpse of a student's module page, drawn in markup so it follows the theme. */
const Preview = () => {
  const { t } = useTranslation();
  return (
    <div aria-hidden="true" className="relative mx-auto w-full max-w-md">
      <div className="absolute -inset-4 rounded-3xl bg-blueState/10 rotate-2" />
      <div className="relative rounded-2xl bg-surface shadow-xl border border-gray5 p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-gray">
              2CS · ISI · G1
            </p>
            <p className="mt-1 text-xl font-bold text-primary">{t("Databases")}</p>
          </div>
          <span className="rounded-full bg-green-50 dark:bg-green-950/40 px-3 py-1 text-xs font-semibold text-green-700 dark:text-green-300">
            {t("{{percent}}% done", { percent: 68 })}
          </span>
        </div>
        <div className="mt-4 h-2 rounded-full bg-gray5">
          <div className="h-2 w-[68%] rounded-full bg-blueState" />
        </div>
        <ul className="mt-6 space-y-3 text-sm">
          {[
            ["Normal forms", "Video · 18 min", "Watched"],
            ["SQL joins", "Video · 24 min", "12 min left"],
            ["Transactions", "PDF · 14 pages", "New"],
          ].map(([title, detail, state]) => (
            <li
              key={title}
              className="flex items-center justify-between rounded-lg border border-gray5 px-4 py-3"
            >
              <span>
                <span className="block font-semibold text-darkGray">{t(title)}</span>
                <span className="block text-gray">{t(detail)}</span>
              </span>
              <span className="text-xs font-medium text-link">{t(state)}</span>
            </li>
          ))}
        </ul>
        <div className="mt-6 flex items-center gap-3 rounded-lg bg-secondary/20 px-4 py-3 text-sm">
          <MdQuiz className="text-xl text-primary" />
          <span className="text-darkGray">
            <span className="font-semibold">{t("Quiz: normalisation")}</span>{" "}
            {t("closes Friday at 18:00")}
          </span>
        </div>
      </div>
    </div>
  );
};

/**
 * The public home page: what E-Learn does for each role and how accounts
 * come about. Signed-in users go straight to their own home page.
 */
const Landing = () => {
  const { t } = useTranslation();
  const { authStatus, userData } = useStateContext();

  if (authStatus === "authenticated") {
    return <Navigate to={`/${userData.role}/${userData.userData.id}`} replace />;
  }

  return (
    <div className="min-h-screen overflow-x-hidden bg-page text-darkGray">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <img
          src={images.logo}
          alt="E-Learn"
          className="h-[44px] w-auto dark:brightness-0 dark:invert"
        />
        <nav aria-label={t("Site")} className="flex items-center gap-6">
          <a href="#features" className="hidden sm:inline font-medium hover:text-link">
            {t("Features")}
          </a>
          <a href="#how-it-works" className="hidden sm:inline font-medium hover:text-link">
            {t("How it works")}
          </a>
          <LanguageSelect />
          <ThemeToggle />
          <Link to="/auth" className={signInClass}>
            {t("Sign in")}
          </Link>
        </nav>
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl items-center gap-16 px-6 pb-20 pt-10 lg:grid-cols-2 lg:pt-16">
          <div>
            <p className="font-semibold text-link">{t("The learning platform of your school")}</p>
            <h1 className="mt-4 text-4xl font-bold leading-tight text-primary sm:text-5xl">
              {t("Courses, quizzes and homework, all in one place.")}
            </h1>
            <p className="mt-6 max-w-xl text-lg text-darkGray2">
              {t(
                "Teachers publish their chapters, videos and quizzes once. Students follow every module of their group, hand in their work and get their marks. Administrators run the classes and accounts."
              )}
            </p>
            <div className="mt-10 flex flex-wrap items-center gap-4">
              <Link to="/auth" className={signInClass}>
                {t("Sign in to E-Learn")}
                <FaArrowRight className="rtl:-scale-x-100" aria-hidden="true" />
              </Link>
              <a
                href="#how-it-works"
                className="rounded-md px-5 py-2.5 font-semibold text-primary hover:bg-surface/60"
              >
                {t("No account yet?")}
              </a>
            </div>
          </div>
          <Preview />
        </section>

        <section aria-labelledby="roles-heading" className="bg-surface py-20">
          <div className="mx-auto max-w-6xl px-6">
            <h2 id="roles-heading" className="text-3xl font-bold text-primary">
              {t("One platform, three points of view")}
            </h2>
            <ul className="mt-10 grid gap-6 md:grid-cols-3">
              {ROLES.map(({ Icon, title, points }) => (
                <li key={title} className="rounded-xl border border-gray5 p-6">
                  <Icon aria-hidden="true" className="text-3xl text-link" />
                  <h3 className="mt-4 text-xl font-bold text-primary">{t(title)}</h3>
                  <ul className="mt-4 space-y-2 text-darkGray2">
                    {points.map((point) => (
                      <li key={point} className="flex gap-2">
                        <span aria-hidden="true" className="text-link">
                          •
                        </span>
                        {t(point)}
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="features" aria-labelledby="features-heading" className="py-20">
          <div className="mx-auto max-w-6xl px-6">
            <h2 id="features-heading" className="text-3xl font-bold text-primary">
              {t("Built for a semester of real work")}
            </h2>
            <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map(({ Icon, title, text }) => (
                <li key={title} className="rounded-xl bg-surface p-6 shadow-sm">
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-lg bg-blueState/10">
                    <Icon aria-hidden="true" className="text-2xl text-link" />
                  </span>
                  <h3 className="mt-4 text-lg font-bold text-primary">{t(title)}</h3>
                  <p className="mt-2 text-darkGray2">{t(text)}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="how-it-works" aria-labelledby="how-heading" className="bg-surface py-20">
          <div className="mx-auto max-w-6xl px-6">
            <h2 id="how-heading" className="text-3xl font-bold text-primary">
              {t("How you get an account")}
            </h2>
            <ol className="mt-10 grid gap-6 md:grid-cols-3">
              {STEPS.map(({ title, text }, index) => (
                <li key={title} className="flex gap-4">
                  <span
                    aria-hidden="true"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-navy font-bold text-white"
                  >
                    {index + 1}
                  </span>
                  <span>
                    <span className="block text-lg font-bold text-primary">{t(title)}</span>
                    <span className="mt-1 block text-darkGray2">{t(text)}</span>
                  </span>
                </li>
              ))}
            </ol>
            <p className="mt-10 text-darkGray2">
              {t("Already invited?")}{" "}
              <Link to="/auth" className="font-semibold text-link hover:underline">
                {t("Sign in")}
              </Link>{" "}
              {t("or use “Forgot password” if the invitation has expired.")}
            </p>
          </div>
        </section>
      </main>

      <footer className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-10 text-sm text-gray">
        <span>© {new Date().getFullYear()} E-Learn</span>
        <Link to="/auth" className="font-medium hover:text-link">
          {t("Sign in")}
        </Link>
      </footer>
    </div>
  );
};

export default Landing;
