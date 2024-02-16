import { NavLink } from "react-router-dom";

/**
 * Tabs that are pages: each one is a link to its own URL, so a tab can be
 * bookmarked or shared and the Back button returns to the previous one.
 * The current tab gets aria-current="page".
 *
 * @param {object} props
 * @param {{ label: string, to: string }[]} props.tabs  `to` relative to the current route or absolute
 * @param {string} props.label  what the tabs switch between, for screen readers
 */
const TabLinks = ({ tabs, label }) => (
  <nav aria-label={label}>
    <ul className="flex gap-4 justify-between lg:justify-around border-gray4 border-b-[3px] w-full overflow-x-auto">
      {tabs.map((tab) => (
        <li key={tab.to}>
          <NavLink
            to={tab.to}
            end
            className={({ isActive }) =>
              `block px-2 pb-2 mb-[-3px] border-b-[4px] font-medium text-center whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-blueState rounded-t ${
                isActive
                  ? "text-blueState border-blueState"
                  : "text-darkGray2 border-transparent hover:text-blueState"
              }`
            }
          >
            {tab.label}
          </NavLink>
        </li>
      ))}
    </ul>
  </nav>
);

export default TabLinks;
