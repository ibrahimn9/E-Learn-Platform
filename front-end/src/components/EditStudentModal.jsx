import { useState } from "react";
import admin from "../services/admin";
import { errorMessage } from "../utils/apiError";
import { notifySuccess } from "../utils/notify";
import Modal from "./ui/Modal";
import Alert from "./ui/Alert";
import Button from "./ui/Button";
import TextField from "./ui/TextField";

/** Edits a student's name, email and group (cohort of the same class). */
const EditStudentModal = ({ student, groupNumber, onClose, onSaved }) => {
  const [draft, setDraft] = useState({
    fullName: student.fullName,
    email: student.email,
    groupNumber: groupNumber ?? "",
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const set = (field) => (event) =>
    setDraft((current) => ({ ...current, [field]: event.target.value }));

  const save = async (event) => {
    event.preventDefault();
    setError("");
    setSaving(true);
    try {
      const response = await admin.editStudent(student.id, {
        fullName: draft.fullName,
        email: draft.email,
        groupNumber: Number(draft.groupNumber),
      });
      notifySuccess(response.data.message);
      onSaved();
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title="Edit student" onClose={onClose}>
      <form onSubmit={save}>
        <Alert>{error}</Alert>
        <TextField label="Full name" value={draft.fullName} onChange={set("fullName")} required />
        <TextField
          label="Email"
          type="email"
          value={draft.email}
          onChange={set("email")}
          required
        />
        <TextField
          label="Group number"
          type="number"
          min={1}
          value={draft.groupNumber}
          onChange={set("groupNumber")}
          required
        />
        <div className="mt-8 flex justify-end gap-3">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? "Saving..." : "Save changes"}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default EditStudentModal;
