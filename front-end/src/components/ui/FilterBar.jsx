import { RxReset } from "react-icons/rx";
import { useTranslation } from "react-i18next";
import images from "../../constants/images";

/** The row of filter menus above a table, with a reset button and a search box on the right. */
const FilterBar = ({ children, onReset, search }) => {
  const { t } = useTranslation();
  return (
    <div className="flex flex-wrap justify-between items-center gap-4 my-4">
      <div className="flex flex-wrap items-center bg-subtle border border-line rounded-lg whitespace-nowrap">
        <span className="p-2 h-[35px] flex items-center">
          <img src={images.filterIcon} alt="" className="dark:invert" />
          <span className="sr-only">{t("Filters")}</span>
        </span>
        {children}
        <button
          type="button"
          className="text-[#B34168] bg-surface font-medium flex items-center gap-2 px-4 h-[35px] border-s border-line rounded-e-lg"
          onClick={onReset}
        >
          <RxReset aria-hidden="true" />
          {t("Reset filters")}
        </button>
      </div>
      {search}
    </div>
  );
};

export default FilterBar;
