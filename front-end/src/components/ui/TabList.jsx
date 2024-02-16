import { useRef } from "react";
import { panelId, tabId } from "./tabIds";

/**
 * A row of tabs (WAI-ARIA tabs pattern, automatic activation): only the
 * selected tab is in the Tab order, the arrow keys, Home and End move to
 * and select another. Pair it with an element having role="tabpanel",
 * id={panelId(prefix, selected)} and aria-labelledby={tabId(prefix, selected)}.
 *
 * @param {object} props
 * @param {{ id: string, label: string }[]} props.tabs
 * @param {string} props.selected  id of the selected tab
 * @param {(id: string) => void} props.onSelect
 * @param {string} props.label  what the tabs switch between, for screen readers
 * @param {string} props.prefix  unique on the page, for the ids
 */
const TabList = ({ tabs, selected, onSelect, label, prefix }) => {
  const refs = useRef({});

  const move = (event, index) => {
    const last = tabs.length - 1;
    const target = {
      ArrowRight: index === last ? 0 : index + 1,
      ArrowLeft: index === 0 ? last : index - 1,
      Home: 0,
      End: last,
    }[event.key];
    if (target === undefined) return;
    event.preventDefault();
    onSelect(tabs[target].id);
    refs.current[tabs[target].id]?.focus();
  };

  return (
    <div
      role="tablist"
      aria-label={label}
      className="flex gap-4 justify-between lg:justify-around border-gray4 border-b-[3px] w-full overflow-x-auto"
    >
      {tabs.map((tab, index) => {
        const isSelected = tab.id === selected;
        return (
          <button
            key={tab.id}
            ref={(node) => {
              refs.current[tab.id] = node;
            }}
            type="button"
            role="tab"
            id={tabId(prefix, tab.id)}
            aria-selected={isSelected}
            aria-controls={panelId(prefix, tab.id)}
            tabIndex={isSelected ? 0 : -1}
            onClick={() => onSelect(tab.id)}
            onKeyDown={(event) => move(event, index)}
            className={`px-2 pb-2 mb-[-3px] border-b-[4px] font-medium text-center whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-blueState rounded-t ${
              isSelected
                ? "text-blueState border-blueState"
                : "text-darkGray2 border-transparent hover:text-blueState"
            }`}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
};

export default TabList;
