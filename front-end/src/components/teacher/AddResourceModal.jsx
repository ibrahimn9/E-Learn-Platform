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
    <Modal title="Add a resource" onClose={onClose}>
      <form onSubmit={save} noValidate>
        <Alert>{errors.root?.server?.message}</Alert>
        <TextField
          label="Description"
          placeholder="What will students find there?"
          error={errors.description?.message}
          {...register("description")}
        />
        <TextField
          label="Link"
          type="url"
          placeholder="https://"
          error={errors.link?.message}
          {...register("link")}
        />
        <TextField label="Type" select error={errors.type?.message} {...register("type")}>
          <option value="">Choose a type</option>
          {RESOURCE_TYPES.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </TextField>
        <div className="mt-8 flex justify-end gap-3">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Adding..." : "Add resource"}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default AddResourceModal;
