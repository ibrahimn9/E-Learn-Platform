import { useState } from "react";
import moduleService from "../services/module";
import { errorMessage } from "../utils/apiError";
import { notifySuccess } from "../utils/notify";
import Modal from "./ui/Modal";
import Alert from "./ui/Alert";
import Button from "./ui/Button";
import TextField, { inputClass } from "./ui/TextField";
import SelectMenu from "./ui/SelectMenu";

const classLabel = (cls) => (cls.specialty ? `${cls.name}/${cls.specialty}` : cls.name);

/** Creates a module for some classes, with its editor and teachers. */
const AddModuleModal = ({ teachers, classes, onClose, onCreated }) => {
  const [draft, setDraft] = useState({
    name: "",
    description: "",
    semester: "",
    classes: [],
    editor: null,
    teachers: [],
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const set = (field) => (value) => setDraft((current) => ({ ...current, [field]: value }));
  const teacherOptions = teachers.map((teacher) => ({
    value: teacher.id,
    label: teacher.fullName,
  }));
  const complete =
    draft.name && draft.semester && draft.classes.length && draft.editor && draft.teachers.length;

  const save = async (event) => {
    event.preventDefault();
    setError("");
    setSaving(true);
    try {
      const response = await moduleService.createModule(draft);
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
    <Modal title="Add a module" onClose={onClose}>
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
          <label htmlFor="add-module-semester" className="text-[#606060] font-medium block mb-1">
            Semester
          </label>
          <select
            id="add-module-semester"
            value={draft.semester}
            onChange={(e) => set("semester")(e.target.value)}
            className={inputClass}
            required
          >
            <option value="">Choose the semester</option>
            <option value="S1">S1</option>
            <option value="S2">S2</option>
          </select>
        </div>
        <p className="text-[#606060] font-medium mb-1">Classes</p>
        <SelectMenu
          variant="field"
          label="Choose the classes"
          multiple
          options={classes.map((cls) => ({ value: cls.id, label: classLabel(cls) }))}
          value={draft.classes}
          onChange={set("classes")}
          className="mb-4"
        />
        <p className="text-[#606060] font-medium mb-1">Editor</p>
        <SelectMenu
          variant="field"
          label="Choose the editor"
          options={teacherOptions}
          value={draft.editor}
          onChange={set("editor")}
          searchPlaceholder="Search teacher"
          className="mb-4"
        />
        <p className="text-[#606060] font-medium mb-1">Teachers</p>
        <SelectMenu
          variant="field"
          label="Choose the teachers"
          multiple
          options={teacherOptions}
          value={draft.teachers}
          onChange={set("teachers")}
          searchPlaceholder="Search teacher"
        />
        <div className="mt-8 flex justify-end gap-3">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving || !complete}>
            {saving ? "Adding..." : "Add module"}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default AddModuleModal;
