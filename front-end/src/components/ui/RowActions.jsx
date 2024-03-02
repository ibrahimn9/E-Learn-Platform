import { useTranslation } from "react-i18next";
import images from "../../constants/images";

/** The edit and delete buttons of a table row; `name` makes their labels specific for screen readers. */
const RowActions = ({ name, onEdit, onDelete }) => {
  const { t } = useTranslation();
  return (
    <div className="border border-line rounded-lg flex items-center justify-center min-w-[36px] w-fit h-[28px] mx-auto">
      {onEdit && (
        <button
          type="button"
          onClick={onEdit}
          aria-label={t("Edit {{name}}", { name })}
          className="w-[34px] h-full flex items-center justify-center rounded-s-lg hover:bg-gray5"
        >
          <img src={images.editIcon} className="w-[16px] aspect-square" alt="" />
        </button>
      )}
      {onEdit && onDelete && <div className="bg-line h-[28px] w-[1px]" />}
      {onDelete && (
        <button
          type="button"
          onClick={onDelete}
          aria-label={t("Delete {{name}}", { name })}
          className={`w-[34px] h-full flex items-center justify-center hover:bg-red-50 dark:hover:bg-red-950/40 ${
            onEdit ? "rounded-e-lg" : "rounded-lg"
          }`}
        >
          <img src={images.deleteIcon} className="w-[16px] aspect-square" alt="" />
        </button>
      )}
    </div>
  );
};

export default RowActions;
