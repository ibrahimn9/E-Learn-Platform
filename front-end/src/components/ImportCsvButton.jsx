import { useState } from "react";
import { useTranslation } from "react-i18next";
import images from "../constants/images";
import { notifyError, notifySuccess } from "../utils/notify";

/**
 * Imports accounts from a CSV file as soon as it is picked. The input is
 * cleared afterwards, so the same file can be picked again once fixed.
 */
const ImportCsvButton = ({ upload, onImported }) => {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);

  const importFile = async (event) => {
    const file = event.target.files[0];
    event.target.value = "";
    if (!file) return;
    setBusy(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const response = await upload(formData);
      notifySuccess(response.data.message);
      onImported();
    } catch (error) {
      notifyError(error, t("The file could not be imported."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <label
      className={`flex items-center gap-2 px-4 py-2 text-link border border-blueState rounded-md font-semibold focus-within:ring-2 focus-within:ring-blueState ${
        busy
          ? "opacity-50 cursor-wait"
          : "cursor-pointer hover:bg-blue-50 dark:hover:bg-blue-950/40"
      }`}
    >
      <img src={images.uploadIcon} alt="" />
      {busy ? t("Importing...") : t("Import CSV file")}
      <input
        type="file"
        accept=".csv,text/csv"
        onChange={importFile}
        disabled={busy}
        className="sr-only"
      />
    </label>
  );
};

export default ImportCsvButton;
