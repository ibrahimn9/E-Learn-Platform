import { IoMdAdd } from "react-icons/io";

/** The dashed "create" tile at the end of a grid of chapters, quizzes, videos... */
const AddItemCard = ({ label, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className="min-h-[200px] w-full bg-surface border border-dashed border-gray4 rounded-md flex flex-col items-center justify-center gap-4 font-medium text-darkGray hover:border-blueState hover:text-link focus:outline-none focus-visible:ring-2 focus-visible:ring-blueState"
  >
    <span className="w-14 h-14 rounded-full bg-page text-link text-3xl flex items-center justify-center">
      <IoMdAdd aria-hidden="true" />
    </span>
    {label}
  </button>
);

export default AddItemCard;
