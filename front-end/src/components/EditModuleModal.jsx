import { useState } from "react";
import moduleService from "../services/module";
import { errorMessage } from "../utils/apiError";
import { notifySuccess } from "../utils/notify";
import Modal from "./ui/Modal";
import Alert from "./ui/Alert";
import Button from "./ui/Button";
import TextField, { inputClass } from "./ui/TextField";
import SelectMenu from "./ui/SelectMenu";

/** Edits a module's name, description, semester, editor and teachers. */
const EditModuleModal = ({ module, teachers, onClose, onSaved }) => {
  const [draft, setDraft] = useState({
    name: module.name,
    description: module.description ?? "",
    semester: module.semester ?? "",
    editorId: module.editorId,
    teachers: module.teachers ?? [],
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const set = (field) => (value) => setDraft((current) => ({ ...current, [field]: value }));

  const teacherOptions = teachers.map((teacher) => ({
    value: teacher.id,
    label: teacher.fullName,
  }));

  const save = async (event) => {
    event.preventDefault();
    setError("");
    setSaving(true);
    try {
      const response = await moduleService.editModule(module.id, {
        name: draft.name,
        description: draft.description,
        semester: draft.semester,
        editor: draft.editorId,
        teachers: draft.teachers,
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
    <Modal title="Edit module" onClose={onClose}>
      <form onSubmit={save}>
        <Alert>{error}</Alert>
        <TextField
          label="Name"
          value={draft.name}
          onChange={(e) => set("name")(e.target.value)}
          required
        />
        <TextField
          label="Description"
          multiline
          rows={3}
          value={draft.description}
          onChange={(e) => set("description")(e.target.value)}
        />
        <div className="mb-4">
          <label htmlFor="edit-module-semester" className="text-[#606060] font-medium block mb-1">
            Semester
          </label>
          <select
            id="edit-module-semester"
            value={draft.semester}
            onChange={(e) => set("semester")(e.target.value)}
            className={inputClass}
          >
            <option value="">Not set</option>
            <option value="S1">S1</option>
            <option value="S2">S2</option>
          </select>
        </div>
        <p className="text-[#606060] font-medium mb-1">Editor</p>
        <SelectMenu
          variant="field"
          label="Choose the editor"
          options={teacherOptions}
          value={draft.editorId}
          onChange={set("editorId")}
          searchPlaceholder="Search teacher"
          className="mb-4"
        />
        <p className="text-[#606060] font-medium mb-1">Teachers</p>
        <SelectMenu
          variant="field"
          label="Choose the teachers"
          options={teacherOptions}
          value={draft.teachers}
          onChange={set("teachers")}
          multiple
          searchPlaceholder="Search teacher"
        />
        <div className="mt-8 flex justify-end gap-3">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving || !draft.name}>
            {saving ? "Saving..." : "Save changes"}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default EditModuleModal;
