import images from "../../constants/images";

/** The edit and delete buttons of a table row; `name` makes their labels specific for screen readers. */
const RowActions = ({ name, onEdit, onDelete }) => (
  <div className="border border-line rounded-lg flex items-center justify-center min-w-[36px] w-fit h-[28px] mx-auto">
    {onEdit && (
      <button
        type="button"
        onClick={onEdit}
        aria-label={`Edit ${name}`}
        className="w-[34px] h-full flex items-center justify-center rounded-l-lg hover:bg-gray5"
      >
        <img src={images.editIcon} className="w-[16px] aspect-square" alt="" />
      </button>
    )}
    {onEdit && onDelete && <div className="bg-line h-[28px] w-[1px]" />}
    {onDelete && (
      <button
        type="button"
        onClick={onDelete}
        aria-label={`Delete ${name}`}
        className={`w-[34px] h-full flex items-center justify-center hover:bg-red-50 dark:hover:bg-red-950/40 ${
          onEdit ? "rounded-r-lg" : "rounded-lg"
        }`}
      >
        <img src={images.deleteIcon} className="w-[16px] aspect-square" alt="" />
      </button>
    )}
  </div>
);

export default RowActions;
