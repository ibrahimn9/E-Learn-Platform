import { useTranslation } from "react-i18next";
import moduleService from "../services/module";
import useZodForm from "../hooks/useZodForm";
import { addModuleSchema } from "../forms/schemas";
import { showServerErrors } from "../forms/serverErrors";
import { notifySuccess } from "../utils/notify";
import Modal from "./ui/Modal";
import Alert from "./ui/Alert";
import Button from "./ui/Button";
import ModuleFormFields from "./ModuleFormFields";

/** Creates a module for some classes, with its editor and teachers. */
const AddModuleModal = ({ teachers, classes, onClose, onCreated }) => {
  const { t } = useTranslation();
  const form = useZodForm(addModuleSchema, {
    defaultValues: {
      name: "",
      description: "",
      semester: "",
      classes: [],
      editor: null,
      teachers: [],
    },
  });
  const {
    handleSubmit,
    formState: { errors, isSubmitting },
  } = form;

  const save = handleSubmit(async (values) => {
    try {
      const response = await moduleService.createModule(values);
      notifySuccess(response.data.message, "Module created");
      onCreated();
      onClose();
    } catch (error) {
      showServerErrors(error, form);
    }
  });

  return (
    <Modal title={t("Add a module")} onClose={onClose}>
      <form onSubmit={save} noValidate>
        <Alert>{errors.root?.server?.message}</Alert>
        <ModuleFormFields
          form={form}
          teachers={teachers}
          classes={classes}
          semesterPlaceholder={t("Choose the semester")}
        />
        <div className="mt-8 flex justify-end gap-3">
          <Button variant="ghost" onClick={onClose}>
            {t("Cancel")}
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? t("Adding...") : t("Add module")}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default AddModuleModal;
