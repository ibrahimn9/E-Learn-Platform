import { useState } from "react";
import teacher from "../../services/teacher";
import { errorMessage } from "../../utils/apiError";
import { notifySuccess } from "../../utils/notify";
import Modal from "../ui/Modal";
import Alert from "../ui/Alert";
import Button from "../ui/Button";
import TextField from "../ui/TextField";

/** Adds a chapter to a module. */
const AddChapterModal = ({ moduleId, onClose, onCreated }) => {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const save = async (event) => {
    event.preventDefault();
    setError("");
    setSaving(true);
    try {
      const response = await teacher.insertChapter(moduleId, { title, description });
      notifySuccess(response.data.message, "Chapter added");
      onCreated();
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title="Add a chapter" onClose={onClose}>
      <form onSubmit={save}>
        <Alert>{error}</Alert>
        <TextField
          label="Title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />
        <TextField
          label="Description"
          multiline
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        <div className="mt-8 flex justify-end gap-3">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving || !title}>
            {saving ? "Adding..." : "Add chapter"}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default AddChapterModal;
