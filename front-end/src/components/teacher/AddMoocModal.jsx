import { useTranslation } from "react-i18next";
import moocService from "../../services/mooc";
import useZodForm from "../../hooks/useZodForm";
import { moocSchema } from "../../forms/schemas";
import { showServerErrors } from "../../forms/serverErrors";
import { VIDEO_ACCEPT, VIDEO_MAX_MB } from "../../constants/uploads";
import { notifySuccess } from "../../utils/notify";
import Modal from "../ui/Modal";
import Alert from "../ui/Alert";
import Button from "../ui/Button";
import TextField from "../ui/TextField";
import FileField from "../ui/FileField";

/** Uploads a video to a module; the server transcodes it in the background. */
const AddMoocModal = ({ moduleId, onClose, onCreated }) => {
  const { t } = useTranslation();
  const form = useZodForm(moocSchema, {
    defaultValues: { title: "", description: "", file: undefined },
  });
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = form;

  const save = handleSubmit(async ({ title, description, file }) => {
    const formData = new FormData();
    formData.append("mooc", file);
    formData.append("videoTitle", title);
    formData.append("videoDescription", description);
    formData.append("moduleId", moduleId);
    try {
      const response = await moocService.insertMooc(formData);
      notifySuccess(response.data.message, "Video uploaded");
      onCreated();
      onClose();
    } catch (error) {
      showServerErrors(error, form, {
        videoTitle: "title",
        videoDescription: "description",
        mooc: "file",
      });
    }
  });

  return (
    <Modal title={t("Add a video")} onClose={onClose}>
      <form onSubmit={save} noValidate>
        <Alert>{errors.root?.server?.message}</Alert>
        <TextField label={t("Title")} error={errors.title?.message} {...register("title")} />
        <TextField
          label={t("Description")}
          multiline
          rows={3}
          error={errors.description?.message}
          {...register("description")}
        />
        <FileField
          label={t("Video")}
          accept={VIDEO_ACCEPT}
          hint={t(
            "MP4, WebM, MKV, MOV or AVI, up to {{size}} MB. It is available once processed, usually within a minute.",
            { size: VIDEO_MAX_MB }
          )}
          error={errors.file?.message}
          {...register("file")}
        />
        <div className="mt-8 flex justify-end gap-3">
          <Button variant="ghost" onClick={onClose} disabled={isSubmitting}>
            {t("Cancel")}
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? t("Uploading...") : t("Upload video")}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default AddMoocModal;
