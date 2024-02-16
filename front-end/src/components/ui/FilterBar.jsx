import { RxReset } from "react-icons/rx";
import images from "../../constants/images";

/** The row of filter menus above a table, with a reset button and a search box on the right. */
const FilterBar = ({ children, onReset, search }) => (
  <div className="flex flex-wrap justify-between items-center gap-4 my-4">
    <div className="flex flex-wrap items-center bg-[#F9F9FB] border border-[#D5D5D5] rounded-lg whitespace-nowrap">
      <span className="p-2 h-[35px] flex items-center">
        <img src={images.filterIcon} alt="" />
        <span className="sr-only">Filters</span>
      </span>
      {children}
      <button
        type="button"
        className="text-[#B34168] bg-white font-medium flex items-center gap-2 px-4 h-[35px] border-l border-[#D5D5D5] rounded-r-lg"
        onClick={onReset}
      >
        <RxReset aria-hidden="true" />
        Reset filters
      </button>
    </div>
    {search}
  </div>
);

export default FilterBar;
