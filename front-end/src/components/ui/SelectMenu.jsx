import { useTranslation } from "react-i18next";
import { useEffect, useId, useRef, useState } from "react";
import { FaChevronDown, FaChevronUp } from "react-icons/fa";
import { IoCheckbox } from "react-icons/io5";
import { MdOutlineCheckBoxOutlineBlank } from "react-icons/md";
import useClickOutside from "../../hooks/useClickOutside";
import SearchInput from "./SearchInput";

const triggerStyles = {
  // a segment of a filter bar
  filter:
    "h-[35px] w-[160px] px-4 py-1 border-s border-line font-medium flex items-center justify-between",
  // a form field in a modal
  field:
    "w-full px-4 py-2 border border-primary rounded-md bg-subtle text-darkGray flex items-center justify-between",
};

/**
 * A dropdown list of options with check marks: several values when
 * `multiple`, otherwise one (picking it again clears it). Long lists get a
 * search box. Replaces the toggle + ref + click-outside + list markup that was
 * copied for every filter.
 *
 * @param {object} props
 * @param {string} props.label  the trigger's text
 * @param {{ value: any, label: string }[]} props.options
 * @param {any[] | any} props.value  an array when `multiple`
 * @param {(value: any) => void} props.onChange
 * @param {boolean} [props.multiple]
 * @param {string} [props.searchPlaceholder]  shows a search box
 * @param {"filter" | "field"} [props.variant]
 * @param {string} [props.labelledBy]  id of a field label naming the menu
 * @param {string} [props.errorId]  id of the field's error message, when there is one
 * @param {(node: HTMLElement | null) => void} [props.fieldRef]  receives the trigger (for focus)
 * @param {() => void} [props.onClose]  called when the open menu closes
 */
const SelectMenu = ({
  label,
  options,
  value,
  onChange,
  multiple = false,
  searchPlaceholder,
  variant = "filter",
  className = "",
  labelledBy,
  errorId,
  fieldRef,
  onClose,
}) => {
  const { t } = useTranslation();
  const [open, setOpenState] = useState(false);
  const [search, setSearch] = useState("");
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const listId = useId();
  const triggerId = useId();
  const setOpen = (next) => {
    if (open && !next) onClose?.();
    setOpenState(next);
  };
  useClickOutside(rootRef, () => setOpen(false));

  const listRef = useRef(null);
  const optionNodes = () => [...(listRef.current?.querySelectorAll('[role="option"]') ?? [])];

  // on opening, focus moves into the menu: its search box, else the selected
  // option, else the first one
  useEffect(() => {
    if (!open) return;
    const root = rootRef.current;
    (
      root?.querySelector("input") ??
      root?.querySelector('[role="option"][aria-selected="true"]') ??
      root?.querySelector('[role="option"]')
    )?.focus();
  }, [open]);

  // listbox keys: arrows, Home and End move, Enter and Space pick
  const onOptionKey = (event, index, optionValue) => {
    const nodes = optionNodes();
    const target = {
      ArrowDown: Math.min(index + 1, nodes.length - 1),
      ArrowUp: index - 1,
      Home: 0,
      End: nodes.length - 1,
    }[event.key];
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      pick(optionValue);
    } else if (target !== undefined) {
      event.preventDefault();
      // above the first option is the search box, when there is one
      (target < 0 ? rootRef.current?.querySelector("input") : nodes[target])?.focus();
    }
  };

  const isSelected = (optionValue) =>
    multiple ? value.includes(optionValue) : value === optionValue;

  const pick = (optionValue) => {
    if (multiple) {
      onChange(
        isSelected(optionValue)
          ? value.filter((item) => item !== optionValue)
          : [...value, optionValue]
      );
    } else {
      onChange(isSelected(optionValue) ? null : optionValue);
      setOpen(false);
      // the option goes away with the menu: keep the focus on the field
      triggerRef.current?.focus();
    }
  };

  const shown = search
    ? options.filter((option) => option.label.toLowerCase().includes(search.toLowerCase()))
    : options;

  const count = multiple ? value.length : value != null && value !== "" ? 1 : 0;
  const summary =
    !multiple && count ? options.find((option) => option.value === value)?.label : null;

  return (
    // only catches Escape from the button or the list inside it
    <div
      role="presentation"
      className={`relative ${className}`}
      ref={rootRef}
      onKeyDown={(event) => {
        // Escape closes the open menu only, not the dialog around it
        if (event.key === "Escape" && open) {
          event.stopPropagation();
          setOpen(false);
          triggerRef.current?.focus();
        }
      }}
    >
      <button
        ref={(node) => {
          triggerRef.current = node;
          fieldRef?.(node);
        }}
        id={triggerId}
        type="button"
        aria-labelledby={labelledBy ? `${labelledBy} ${triggerId}` : undefined}
        aria-describedby={errorId}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen(!open)}
        className={`${triggerStyles[variant]} ${
          errorId ? "!border-red-500 dark:!border-red-400" : ""
        } focus:outline-none focus-visible:ring-2 focus-visible:ring-blueState`}
      >
        <span className="truncate">
          {summary ?? label}
          {multiple && count > 0 && (
            <span className="ms-2 rounded-full bg-blueState text-white text-xs px-2 py-[1px]">
              {count}
            </span>
          )}
        </span>
        {open ? (
          <FaChevronUp className="text-gray text-sm shrink-0" aria-hidden="true" />
        ) : (
          <FaChevronDown className="text-gray text-sm shrink-0" aria-hidden="true" />
        )}
      </button>
      {open && (
        <div className="absolute min-w-full w-max max-w-[320px] bg-surface rounded-lg z-[150] top-[115%] start-0 shadow-[0_0_10px_rgba(0,0,0,0.2)]">
          {searchPlaceholder && (
            // ArrowDown in the search box goes to the first option
            <div
              role="presentation"
              className="p-2"
              onKeyDown={(event) => {
                if (event.key !== "ArrowDown") return;
                event.preventDefault();
                optionNodes()[0]?.focus();
              }}
            >
              <SearchInput
                label={searchPlaceholder}
                value={search}
                onChange={setSearch}
                className="w-full"
              />
            </div>
          )}
          {shown.length ? (
            <ul
              ref={listRef}
              id={listId}
              role="listbox"
              aria-multiselectable={multiple || undefined}
              aria-label={label}
              className="max-h-[200px] overflow-y-auto py-1"
            >
              {shown.map((option, index) => {
                const selected = isSelected(option.value);
                return (
                  <li
                    key={option.value}
                    role="option"
                    aria-selected={selected}
                    tabIndex={-1}
                    onClick={() => pick(option.value)}
                    onKeyDown={(event) => onOptionKey(event, index, option.value)}
                    className="flex items-center gap-2 px-4 py-2 text-sm text-darkGray cursor-pointer hover:bg-gray5 focus:bg-gray5 focus:outline-none"
                  >
                    {selected ? (
                      <IoCheckbox className="text-link text-lg shrink-0" aria-hidden="true" />
                    ) : (
                      <MdOutlineCheckBoxOutlineBlank
                        className="text-gray text-lg shrink-0"
                        aria-hidden="true"
                      />
                    )}
                    <span>{option.label}</span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="px-4 py-2 text-sm text-gray">{t("No match")}</p>
          )}
        </div>
      )}
    </div>
  );
};

export default SelectMenu;
