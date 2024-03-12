import { useTranslation } from "react-i18next";
import moduleService from "../services/module";
import useZodForm from "../hooks/useZodForm";
import { editModuleSchema } from "../forms/schemas";
import { showServerErrors } from "../forms/serverErrors";
import { notifySuccess } from "../utils/notify";
import Modal from "./ui/Modal";
import Alert from "./ui/Alert";
import Button from "./ui/Button";
import ModuleFormFields from "./ModuleFormFields";

/** Edits a module's name, description, semester, editor and teachers. */
const EditModuleModal = ({ module, teachers, onClose, onSaved }) => {
  const { t } = useTranslation();
  const form = useZodForm(editModuleSchema, {
    defaultValues: {
      name: module.name,
      description: module.description ?? "",
      semester: module.semester ?? "",
      editor: module.editorId ?? null,
      teachers: module.teachers ?? [],
    },
  });
  const {
    handleSubmit,
    formState: { errors, isSubmitting },
  } = form;

  const save = handleSubmit(async ({ semester, ...values }) => {
    try {
      // "Not set" leaves the semester as it is
      const body = semester ? { ...values, semester } : values;
      const response = await moduleService.editModule(module.id, body);
      notifySuccess(response.data.message, "Module updated");
      onSaved();
      onClose();
    } catch (error) {
      showServerErrors(error, form);
    }
  });

  return (
    <Modal title={t("Edit module")} onClose={onClose}>
      <form onSubmit={save} noValidate>
        <Alert>{errors.root?.server?.message}</Alert>
        <ModuleFormFields form={form} teachers={teachers} semesterPlaceholder={t("Not set")} />
        <div className="mt-8 flex justify-end gap-3">
          <Button variant="ghost" onClick={onClose}>
            {t("Cancel")}
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? t("Saving...") : t("Save changes")}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default EditModuleModal;
