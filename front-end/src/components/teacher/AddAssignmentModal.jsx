import { useState } from "react";
import assignmentService from "../../services/assignment";
import { DOCUMENT_ACCEPT } from "../../constants/uploads";
import { errorMessage } from "../../utils/apiError";
import { notifySuccess } from "../../utils/notify";
import Modal from "../ui/Modal";
import Alert from "../ui/Alert";
import Button from "../ui/Button";
import TextField from "../ui/TextField";
import FileField from "../ui/FileField";

const emptyForm = { name: "", description: "", timeEnd: "" };

// the earliest deadline the picker offers: now, in local time
const nowLocal = () => {
  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset(), 0, 0);
  return now.toISOString().slice(0, 16);
};

/** Publishes an assignment (statement file + deadline) in a module. */
const AddAssignmentModal = ({ moduleId, onClose, onCreated }) => {
  const [form, setForm] = useState(emptyForm);
  const [file, setFile] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const change = (event) => setForm({ ...form, [event.target.name]: event.target.value });

  const save = async (event) => {
    event.preventDefault();
    setError("");
    setSaving(true);
    try {
      const formData = new FormData();
      formData.append("moduleId", moduleId);
      formData.append("name", form.name);
      formData.append("description", form.description);
      formData.append("timeEnd", form.timeEnd);
      formData.append("file", file);
      const response = await assignmentService.create(formData);
      notifySuccess(response.data?.message, "Assignment created");
      onCreated();
      onClose();
    } catch (err) {
      // stays in the form, next to what needs fixing
      setError(errorMessage(err, "The assignment could not be created."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title="Create an assignment" onClose={onClose}>
      <form onSubmit={save}>
        <Alert>{error}</Alert>
        <TextField label="Name" name="name" value={form.name} onChange={change} required />
        <TextField
          label="Description"
          name="description"
          multiline
          rows={3}
          value={form.description}
          onChange={change}
          required
        />
        <TextField
          label="Deadline"
          name="timeEnd"
          type="datetime-local"
          min={nowLocal()}
          value={form.timeEnd}
          onChange={change}
          required
        />
        <FileField
          label="Statement"
          accept={DOCUMENT_ACCEPT}
          onFile={setFile}
          hint="The file students download: PDF, Word, PowerPoint, text or an archive."
          required
        />
        <div className="mt-8 flex justify-end gap-3">
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={saving || !form.name || !form.description || !form.timeEnd || !file}
          >
            {saving ? "Creating..." : "Create assignment"}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default AddAssignmentModal;
