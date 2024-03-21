import { useTranslation } from "react-i18next";
import submissionService from "../../services/submission";
import { fileUrl } from "../../services/http";
import useZodForm from "../../hooks/useZodForm";
import { submissionSchema } from "../../forms/schemas";
import { showServerErrors } from "../../forms/serverErrors";
import { DOCUMENT_ACCEPT, DOCUMENT_MAX_MB } from "../../constants/uploads";
import { notifySuccess } from "../../utils/notify";
import Modal from "../ui/Modal";
import Alert from "../ui/Alert";
import Button from "../ui/Button";
import FileField from "../ui/FileField";
import { formatDateTime } from "../../utils/datetime";

const formatDeadline = (date) => formatDateTime(date, { dateStyle: "full", timeStyle: "short" });

/** An assignment's instructions and statement, and the form to hand in one's work. */
const SubmitWorkModal = ({ assignment, onClose, onSubmitted }) => {
  const { t } = useTranslation();
  const deadline = new Date(assignment.timeEnd);
  const closed = deadline < new Date();
  const form = useZodForm(submissionSchema, { defaultValues: { file: undefined } });
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = form;

  const save = handleSubmit(async ({ file }) => {
    const formData = new FormData();
    formData.append("file", file);
    try {
      await submissionService.submit(formData, assignment.id);
      notifySuccess("Your work was handed in");
      onSubmitted();
      onClose();
    } catch (error) {
      showServerErrors(error, form, {}, "Your work could not be submitted, please retry.");
    }
  });

  return (
    <Modal title={assignment.name} onClose={onClose}>
      <p className={`mb-4 ${closed ? "text-red-700 dark:text-red-300" : "text-darkGray"}`}>
        {closed ? t("Closed on") : t("Due")}{" "}
        <time dateTime={deadline.toISOString()}>{formatDeadline(deadline)}</time>
      </p>
      {assignment.description && (
        <>
          <h3 className="font-semibold text-primary">{t("Instructions")}</h3>
          <p className="mb-4 whitespace-pre-line">{assignment.description}</p>
        </>
      )}
      <a
        href={fileUrl(assignment.uploadedLink)}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-block mb-6 text-link underline"
      >
        {t("Download the statement")}
      </a>
      {closed ? (
        <div className="flex justify-end">
          <Button variant="ghost" onClick={onClose}>
            {t("Close")}
          </Button>
        </div>
      ) : (
        <form onSubmit={save} noValidate>
          <Alert>{errors.root?.server?.message}</Alert>
          <FileField
            label={t("Your work")}
            accept={DOCUMENT_ACCEPT}
            hint={t("One file (an archive for several), up to {{size}} MB.", {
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
              {isSubmitting ? t("Sending...") : t("Hand in")}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
};

export default SubmitWorkModal;
