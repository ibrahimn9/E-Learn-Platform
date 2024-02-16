import { BiSolidDashboard } from "react-icons/bi";
import { IoDocumentText } from "react-icons/io5";
import { MdVideoLibrary, MdWorkHistory, MdQuiz } from "react-icons/md";
import { BsFolderSymlinkFill } from "react-icons/bs";
import useCurrentUser from "../hooks/useCurrentUser";
import SideBar from "./layout/SideBar";

/** The navigation of the teacher area. */
const TeacherSideBar = () => {
  const { user } = useCurrentUser();
  const home = `/teacher/${user?.id}`;
  return (
    <SideBar
      homeRoute={home}
      items={[
        { name: "Dashboard", Icon: BiSolidDashboard, route: home },
        { name: "My Courses", Icon: IoDocumentText, route: `${home}/course-management` },
        { name: "My MOOCs", Icon: MdVideoLibrary, route: `${home}/mooc-management` },
        { name: "Resources", Icon: BsFolderSymlinkFill, route: `${home}/resource-management` },
        { name: "Homework", Icon: MdWorkHistory, route: `${home}/assignment-management` },
        { name: "Quiz", Icon: MdQuiz, route: `${home}/quiz-management` },
      ]}
    />
  );
};

export default TeacherSideBar;
