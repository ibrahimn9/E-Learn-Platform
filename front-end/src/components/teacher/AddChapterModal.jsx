import teacher from "../../services/teacher";
import useZodForm from "../../hooks/useZodForm";
import { chapterSchema } from "../../forms/schemas";
import { showServerErrors } from "../../forms/serverErrors";
import { notifySuccess } from "../../utils/notify";
import Modal from "../ui/Modal";
import Alert from "../ui/Alert";
import Button from "../ui/Button";
import TextField from "../ui/TextField";

/** Adds a chapter to a module. */
const AddChapterModal = ({ moduleId, onClose, onCreated }) => {
  const form = useZodForm(chapterSchema, { defaultValues: { title: "", description: "" } });
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = form;

  const save = handleSubmit(async (values) => {
    try {
      const response = await teacher.insertChapter(moduleId, values);
      notifySuccess(response.data.message, "Chapter added");
      onCreated();
      onClose();
    } catch (error) {
      showServerErrors(error, form);
    }
  });

  return (
    <Modal title="Add a chapter" onClose={onClose}>
      <form onSubmit={save} noValidate>
        <Alert>{errors.root?.server?.message}</Alert>
        <TextField label="Title" error={errors.title?.message} {...register("title")} />
        <TextField
          label="Description"
          multiline
          rows={3}
          error={errors.description?.message}
          {...register("description")}
        />
        <div className="mt-8 flex justify-end gap-3">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Adding..." : "Add chapter"}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default AddChapterModal;
