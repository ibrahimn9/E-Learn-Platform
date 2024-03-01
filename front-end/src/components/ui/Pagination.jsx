import { FaChevronLeft, FaChevronRight } from "react-icons/fa";

const buttonClass =
  "flex items-center gap-2 px-4 py-2 bg-subtle border border-line text-gray rounded-md font-semibold hover:opacity-[0.8] disabled:opacity-40 disabled:cursor-not-allowed";

/** Previous / next buttons and "page x of y" under a paginated table. */
const Pagination = ({ page, pageCount, onPageChange }) => {
  if (pageCount <= 1) return null;
  return (
    <nav
      aria-label="Pagination"
      className="mx-auto mt-6 max-w-xl flex items-center justify-center gap-6 mb-8"
    >
      <button
        type="button"
        className={buttonClass}
        onClick={() => onPageChange(page - 1)}
        disabled={page <= 1}
      >
        <FaChevronLeft className="rtl:-scale-x-100" aria-hidden="true" />
        Previous
      </button>
      <span className="text-gray text-sm" aria-live="polite">
        Page {page} of {pageCount}
      </span>
      <button
        type="button"
        className={buttonClass}
        onClick={() => onPageChange(page + 1)}
        disabled={page >= pageCount}
      >
        Next
        <FaChevronRight className="rtl:-scale-x-100" aria-hidden="true" />
      </button>
    </nav>
  );
};

export default Pagination;
