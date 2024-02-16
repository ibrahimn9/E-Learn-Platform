import { useState } from "react";
import { Link } from "react-router-dom";
import { FaChevronRight, FaChevronDown } from "react-icons/fa";
import { ImRadioUnchecked } from "react-icons/im";
import images from "../constants/images";
import useCurrentUser from "../hooks/useCurrentUser";
import { fileUrl } from "../services/http";

/**
 * The outline of one or more modules: chapters that unfold into their
 * documents. The first chapter starts open.
 */
const CourseSideBar = ({ modules = [] }) => {
  const { user, role } = useCurrentUser();
  // chapters the reader opened or closed; the others follow the default
  const [toggled, setToggled] = useState({});
  const firstChapterId = modules[0]?.chapters?.[0]?.id;
  const isOpen = (chapterId) => toggled[chapterId] ?? chapterId === firstChapterId;
  const toggle = (chapterId) =>
    setToggled((current) => ({ ...current, [chapterId]: !isOpen(chapterId) }));

  return (
    <aside className="hidden sm:flex fixed left-0 top-0 h-screen z-[100] bg-white p-4 sm:w-[200px] md:w-[260px] border-r border-gray4 flex-col items-center">
      <Link
        to={`/${role}/${user?.id}`}
        className="rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-blueState"
      >
        <img src={images.logo} className="h-[50px] w-auto" alt="E-Learn, back to the dashboard" />
      </Link>
      <nav aria-label="Course outline" className="mt-[5vh] overflow-y-auto w-full">
        {modules.map((module) => (
          <section key={module.id} className="mt-5">
            <h2 className="text-primary text-lg font-medium">{module.name}</h2>
            <ul>
              {module.chapters?.map((chapter) => {
                const open = isOpen(chapter.id);
                const listId = `outline-chapter-${chapter.id}`;
                return (
                  <li key={chapter.id} className="mt-2 ml-3">
                    <button
                      type="button"
                      onClick={() => toggle(chapter.id)}
                      aria-expanded={open}
                      aria-controls={listId}
                      className="flex items-center gap-2 text-primary text-left rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-blueState"
                    >
                      {open ? (
                        <FaChevronDown aria-hidden="true" />
                      ) : (
                        <FaChevronRight aria-hidden="true" />
                      )}
                      {chapter.title}
                    </button>
                    {open && (
                      <ul id={listId} className="mt-1 ml-6 space-y-1">
                        {chapter.documents.map((doc) => (
                          <li key={doc.id} className="flex items-center gap-2">
                            <ImRadioUnchecked className="text-gray shrink-0" aria-hidden="true" />
                            <a
                              href={fileUrl(doc.file)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-darkGray2 hover:text-blueState hover:underline"
                            >
                              {doc.title}
                            </a>
                          </li>
                        ))}
                        {!chapter.documents.length && (
                          <li className="text-gray text-sm">No document yet</li>
                        )}
                      </ul>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </nav>
    </aside>
  );
};

export default CourseSideBar;
