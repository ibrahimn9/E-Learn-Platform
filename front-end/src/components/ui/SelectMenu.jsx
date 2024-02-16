import { useId, useRef, useState } from "react";
import { FaChevronDown, FaChevronUp } from "react-icons/fa";
import { IoCheckbox } from "react-icons/io5";
import { MdOutlineCheckBoxOutlineBlank } from "react-icons/md";
import useClickOutside from "../../hooks/useClickOutside";
import SearchInput from "./SearchInput";

const triggerStyles = {
  // a segment of a filter bar
  filter:
    "h-[35px] w-[160px] px-4 py-1 border-l border-[#D5D5D5] font-medium flex items-center justify-between",
  // a form field in a modal
  field:
    "w-full px-4 py-2 border border-primary rounded-md bg-[#F5F6FA] text-darkGray flex items-center justify-between",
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
    }
  };

  const shown = search
    ? options.filter((option) => option.label.toLowerCase().includes(search.toLowerCase()))
    : options;

  const count = multiple ? value.length : value != null && value !== "" ? 1 : 0;
  const summary =
    !multiple && count ? options.find((option) => option.value === value)?.label : null;

  return (
    <div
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
        aria-invalid={errorId ? true : undefined}
        aria-describedby={errorId}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen(!open)}
        className={`${triggerStyles[variant]} ${
          errorId ? "!border-red-500" : ""
        } focus:outline-none focus-visible:ring-2 focus-visible:ring-blueState`}
      >
        <span className="truncate">
          {summary ?? label}
          {multiple && count > 0 && (
            <span className="ml-2 rounded-full bg-blueState text-white text-xs px-2 py-[1px]">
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
        <div className="absolute min-w-full w-max max-w-[320px] bg-white rounded-lg z-[150] top-[115%] left-0 shadow-[0_0_10px_rgba(0,0,0,0.2)]">
          {searchPlaceholder && (
            <div className="p-2">
              <SearchInput
                label={searchPlaceholder}
                value={search}
                onChange={setSearch}
                autoFocus
                className="w-full"
              />
            </div>
          )}
          <ul
            id={listId}
            role="listbox"
            aria-multiselectable={multiple || undefined}
            aria-label={label}
            className="max-h-[200px] overflow-y-auto py-1"
          >
            {shown.map((option) => {
              const selected = isSelected(option.value);
              return (
                <li key={option.value} role="option" aria-selected={selected}>
                  <button
                    type="button"
                    onClick={() => pick(option.value)}
                    className="w-full flex items-center gap-2 px-4 py-2 text-sm text-left text-[#242B2E] hover:bg-gray5 focus:bg-gray5 focus:outline-none"
                  >
                    {selected ? (
                      <IoCheckbox className="text-blueState text-lg shrink-0" aria-hidden="true" />
                    ) : (
                      <MdOutlineCheckBoxOutlineBlank
                        className="text-gray text-lg shrink-0"
                        aria-hidden="true"
                      />
                    )}
                    <span>{option.label}</span>
                  </button>
                </li>
              );
            })}
            {!shown.length && <li className="px-4 py-2 text-sm text-gray">No match</li>}
          </ul>
        </div>
      )}
    </div>
  );
};

export default SelectMenu;
