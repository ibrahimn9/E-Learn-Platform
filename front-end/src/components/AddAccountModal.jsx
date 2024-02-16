import { useState } from "react";
import { errorMessage } from "../utils/apiError";
import { notifySuccess } from "../utils/notify";
import Modal from "./ui/Modal";
import Alert from "./ui/Alert";
import Button from "./ui/Button";
import TextField from "./ui/TextField";
import SelectMenu from "./ui/SelectMenu";

const classLabel = (cls) => (cls.specialty ? `${cls.name}/${cls.specialty}` : cls.name);

/**
 * Creates one student or teacher account. Students also get a class and a
 * group. Without a password the API emails the person an invitation instead.
 */
const AddAccountModal = ({ role, classes = [], create, onClose, onCreated }) => {
  const [draft, setDraft] = useState({
    fullName: "",
    email: "",
    password: "",
    classId: null,
    groupNumber: "",
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const set = (field) => (event) =>
    setDraft((current) => ({ ...current, [field]: event.target.value }));
  const isStudent = role === "student";

  const save = async (event) => {
    event.preventDefault();
    setError("");
    setSaving(true);
    try {
      const body = { fullName: draft.fullName, email: draft.email };
      if (draft.password) body.password = draft.password;
      if (isStudent) {
        body.classId = draft.classId;
        body.groupNumber = Number(draft.groupNumber);
      }
      const response = await create(body);
      notifySuccess(response.data.message);
      onCreated();
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title={isStudent ? "Add a student" : "Add a teacher"} onClose={onClose}>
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
          label="Password (optional)"
          type="password"
          autoComplete="new-password"
          value={draft.password}
          onChange={set("password")}
        />
        <p className="-mt-2 mb-4 text-sm text-gray">
          Leave it empty to email an invitation: the person then chooses their own password.
        </p>
        {isStudent && (
          <>
            <p className="text-[#606060] font-medium mb-1">Class</p>
            <SelectMenu
              variant="field"
              label="Choose the class"
              options={classes.map((cls) => ({ value: cls.id, label: classLabel(cls) }))}
              value={draft.classId}
              onChange={(classId) => setDraft((current) => ({ ...current, classId }))}
              className="mb-4"
            />
            <TextField
              label="Group number"
              type="number"
              min={1}
              value={draft.groupNumber}
              onChange={set("groupNumber")}
              required
            />
          </>
        )}
        <div className="mt-8 flex justify-end gap-3">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving || (isStudent && !draft.classId)}>
            {saving ? "Adding..." : "Add"}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default AddAccountModal;
