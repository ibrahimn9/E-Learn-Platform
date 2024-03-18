import { useTranslation } from "react-i18next";
import teacher from "../../services/teacher";
import useZodForm from "../../hooks/useZodForm";
import { DOCUMENT_TYPES, documentSchema } from "../../forms/schemas";
import { showServerErrors } from "../../forms/serverErrors";
import { DOCUMENT_ACCEPT, DOCUMENT_MAX_MB } from "../../constants/uploads";
import { notifySuccess } from "../../utils/notify";
import Modal from "../ui/Modal";
import Alert from "../ui/Alert";
import Button from "../ui/Button";
import TextField from "../ui/TextField";
import FileField from "../ui/FileField";

/** Uploads a document (lecture, tutorial or lab) into a chapter. */
const AddDocumentModal = ({ chapter, onClose, onCreated }) => {
  const { t } = useTranslation();
  const form = useZodForm(documentSchema, {
    defaultValues: { title: "", description: "", type: "", file: undefined },
  });
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = form;

  const save = handleSubmit(async (values) => {
    const formData = new FormData();
    Object.entries(values).forEach(([key, value]) => formData.append(key, value));
    try {
      const response = await teacher.insertDocument(chapter.id, formData);
      notifySuccess(response.data.message, "Document added");
      onCreated();
      onClose();
    } catch (error) {
      showServerErrors(error, form);
    }
  });

  return (
    <Modal title={t('Add a document to "{{title}}"', { title: chapter.title })} onClose={onClose}>
      <form onSubmit={save} noValidate>
        <Alert>{errors.root?.server?.message}</Alert>
        <TextField label={t("Title")} error={errors.title?.message} {...register("title")} />
        <TextField
          label={t("Description")}
          multiline
          rows={2}
          error={errors.description?.message}
          {...register("description")}
        />
        <TextField label={t("Type")} select error={errors.type?.message} {...register("type")}>
          <option value="">{t("Choose the type")}</option>
          {DOCUMENT_TYPES.map((type) => (
            <option key={type.value} value={type.value}>
              {t(type.label)}
            </option>
          ))}
        </TextField>
        <FileField
          label={t("File")}
          accept={DOCUMENT_ACCEPT}
          hint={t("PDF, Office, text, image or archive, up to {{size}} MB.", {
            size: DOCUMENT_MAX_MB,
          })}
          error={errors.file?.message}
          {...register("file")}
        />
        <div className="mt-8 flex justify-end gap-3">
          <Button variant="ghost" onClick={onClose} disabled={isSubmitting}>
            {t("Cancel")}
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? t("Uploading...") : t("Add document")}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default AddDocumentModal;
