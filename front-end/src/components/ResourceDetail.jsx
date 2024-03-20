import { useTranslation } from "react-i18next";
import { RiPlayList2Fill } from "react-icons/ri";
import { FaYoutube } from "react-icons/fa";
import { BiSolidUserRectangle } from "react-icons/bi";
import { FaLink } from "react-icons/fa";

import { safeHref } from "../utils/safeUrl";
import { EmptyState } from "./ui/QueryState";

const ResourceDetail = ({ resources = [] }) => {
  const { t } = useTranslation();
  const types = [
    { name: "ytVd", icon: <FaYoutube /> },
    { name: "ytPl", icon: <RiPlayList2Fill /> },
    { name: "ytCh", icon: <BiSolidUserRectangle /> },
    { name: "ot", icon: <FaLink /> },
  ];

  if (!resources.length) {
    return <EmptyState title={t("No resource has been shared in this module yet")} />;
  }

  return (
    <div className="mt-12 w-full">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 ms-2">
        {resources.map((resource) => (
          <div key={resource.id} className="relative">
            <div className="absolute flex justify-center items-center w-[50px] h-[50px] rounded-full bg-navy text-white text-[25px] start-[95%] top-0 translate-x-[-50%] rtl:translate-x-[50%] translate-y-[-50%]">
              {types.find((type) => type.name === resource.type)?.icon}
            </div>
            <div className="bg-blueState rounded-t-md p-4 h-1/2 w-full">
              <a href={safeHref(resource.link)} target="_blank" rel="noopener noreferrer">
                <p className="text-white underline cursor-pointer max-w-[85%] break-words">
                  {resource.link}
                </p>
              </a>
            </div>
            <div className="bg-surface rounded-b-md p-4 h-1/2 w-full">
              <p>{resource.description}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ResourceDetail;
