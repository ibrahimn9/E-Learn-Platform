import { IoSearchOutline } from "react-icons/io5";

/** A search box; `label` is both its placeholder and its accessible name. */
const SearchInput = ({ label, value, onChange, className = "", ...props }) => (
  <div
    className={`flex items-center bg-surface gap-2 border border-line px-3 h-[35px] rounded-md focus-within:ring-2 focus-within:ring-blueState ${className}`}
  >
    <IoSearchOutline className="text-gray text-xl shrink-0" aria-hidden="true" />
    <input
      type="search"
      aria-label={label}
      placeholder={label}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className="outline-none w-full text-sm bg-transparent"
      {...props}
    />
  </div>
);

export default SearchInput;
