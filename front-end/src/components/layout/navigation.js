import { BiSolidDashboard } from "react-icons/bi";
import { IoDocumentText } from "react-icons/io5";
import {
  MdVideoLibrary,
  MdWorkHistory,
  MdQuiz,
  MdSchool,
  MdGroups,
  MdViewModule,
  MdGrading,
  MdHistory,
  MdManageHistory,
} from "react-icons/md";
import { BsFolderSymlinkFill } from "react-icons/bs";
import { FaChalkboardTeacher } from "react-icons/fa";

/**
 * The navigation of each area, as paths below /<role>/<id>. "" is the
 * area's home page.
 *
 * @type {Record<"admin" | "teacher" | "student", { name: string, Icon: import("react-icons").IconType, path: string }[]>}
 */
export const NAVIGATION = {
  admin: [
    { name: "Dashboard", Icon: BiSolidDashboard, path: "" },
    { name: "Teachers", Icon: FaChalkboardTeacher, path: "manage-teachers" },
    { name: "Students", Icon: MdSchool, path: "manage-students" },
    { name: "Cohorts", Icon: MdGroups, path: "manage-cohorts" },
    { name: "Modules", Icon: MdViewModule, path: "manage-modules" },
    { name: "Activity log", Icon: MdManageHistory, path: "activity-log" },
  ],
  teacher: [
    { name: "Dashboard", Icon: BiSolidDashboard, path: "" },
    { name: "My Courses", Icon: IoDocumentText, path: "course-management" },
    { name: "My MOOCs", Icon: MdVideoLibrary, path: "mooc-management" },
    { name: "Resources", Icon: BsFolderSymlinkFill, path: "resource-management" },
    { name: "Homework", Icon: MdWorkHistory, path: "assignment-management" },
    { name: "Quiz", Icon: MdQuiz, path: "quiz-management" },
    { name: "Gradebook", Icon: MdGrading, path: "gradebook" },
  ],
  student: [
    { name: "My courses", Icon: BiSolidDashboard, path: "" },
    { name: "Assignments", Icon: MdWorkHistory, path: "assignments" },
    { name: "History", Icon: MdHistory, path: "history" },
  ],
};

/** The area's links with their full routes. */
export const navigationOf = (role, userId) =>
  (NAVIGATION[role] ?? []).map((item) => ({
    ...item,
    route: item.path ? `/${role}/${userId}/${item.path}` : `/${role}/${userId}`,
  }));

/** Roles that get notifications: students, about their quizzes, assignments and grades. */
export const NOTIFIED_ROLES = ["student"];
