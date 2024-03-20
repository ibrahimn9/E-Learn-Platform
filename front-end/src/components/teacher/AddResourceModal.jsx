import { useTranslation } from "react-i18next";
import resourceService from "../../services/resource";
import useZodForm from "../../hooks/useZodForm";
import { resourceSchema } from "../../forms/schemas";
import { showServerErrors } from "../../forms/serverErrors";
import { RESOURCE_TYPES } from "../../constants/resourceTypes";
import { notifySuccess } from "../../utils/notify";
import Modal from "../ui/Modal";
import Alert from "../ui/Alert";
import Button from "../ui/Button";
import TextField from "../ui/TextField";

/** Shares an external link (a video, a playlist, a website) with a module. */
const AddResourceModal = ({ moduleId, onClose, onCreated }) => {
  const { t } = useTranslation();
  const form = useZodForm(resourceSchema, {
    defaultValues: { description: "", link: "", type: "" },
  });
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = form;

  const save = handleSubmit(async (values) => {
    try {
      const response = await resourceService.createResource({ ...values, moduleId });
      notifySuccess(response.data.message, "Resource added");
      onCreated();
      onClose();
    } catch (error) {
      showServerErrors(error, form);
    }
  });

  return (
    <Modal title={t("Add a resource")} onClose={onClose}>
      <form onSubmit={save} noValidate>
        <Alert>{errors.root?.server?.message}</Alert>
        <TextField
          label={t("Description")}
          placeholder={t("What will students find there?")}
          error={errors.description?.message}
          {...register("description")}
        />
        <TextField
          label={t("Link")}
          type="url"
          placeholder="https://"
          error={errors.link?.message}
          {...register("link")}
        />
        <TextField label={t("Type")} select error={errors.type?.message} {...register("type")}>
          <option value="">{t("Choose a type")}</option>
          {RESOURCE_TYPES.map((option) => (
            <option key={option.value} value={option.value}>
              {t(option.label)}
            </option>
          ))}
        </TextField>
        <div className="mt-8 flex justify-end gap-3">
          <Button variant="ghost" onClick={onClose}>
            {t("Cancel")}
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? t("Adding...") : t("Add resource")}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default AddResourceModal;
