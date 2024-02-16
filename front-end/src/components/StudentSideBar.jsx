import { BiSolidDashboard } from "react-icons/bi";
import { MdWorkHistory } from "react-icons/md";
import useCurrentUser from "../hooks/useCurrentUser";
import SideBar from "./layout/SideBar";

/** The navigation of the student area. */
const StudentSideBar = () => {
  const { user } = useCurrentUser();
  const home = `/student/${user?.id}`;
  return (
    <SideBar
      homeRoute={home}
      items={[
        { name: "My courses", Icon: BiSolidDashboard, route: home },
        { name: "Assignments", Icon: MdWorkHistory, route: `${home}/assignments` },
      ]}
    />
  );
};

export default StudentSideBar;
