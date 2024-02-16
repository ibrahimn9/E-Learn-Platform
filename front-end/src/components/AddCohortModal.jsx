import { useState } from "react";
import cohortService from "../services/cohort";
import { errorMessage } from "../utils/apiError";
import { notifySuccess } from "../utils/notify";
import Modal from "./ui/Modal";
import Alert from "./ui/Alert";
import Button from "./ui/Button";
import TextField from "./ui/TextField";
import SelectMenu from "./ui/SelectMenu";

const classLabel = (cls) => (cls.specialty ? `${cls.name}/${cls.specialty}` : cls.name);

/** Creates a group of a class (and specialty), with its teachers. */
const AddCohortModal = ({ teachers, classes, onClose, onCreated }) => {
  const [classId, setClassId] = useState(null);
  const [groupNumber, setGroupNumber] = useState("");
  const [teacherIds, setTeacherIds] = useState([]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const save = async (event) => {
    event.preventDefault();
    const cls = classes.find((item) => item.id === classId);
    setError("");
    setSaving(true);
    try {
      const response = await cohortService.createCohort({
        className: cls.name,
        specialty: cls.specialty ?? undefined,
        groupNumber: Number(groupNumber),
        teachers: teacherIds,
      });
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
    <Modal title="Add a cohort" onClose={onClose}>
      <form onSubmit={save}>
        <Alert>{error}</Alert>
        <p className="text-[#606060] font-medium mb-1">Class</p>
        <SelectMenu
          variant="field"
          label="Choose the class"
          options={classes.map((cls) => ({ value: cls.id, label: classLabel(cls) }))}
          value={classId}
          onChange={setClassId}
          className="mb-4"
        />
        <TextField
          label="Group number"
          type="number"
          min={1}
          value={groupNumber}
          onChange={(e) => setGroupNumber(e.target.value)}
          required
        />
        <p className="text-[#606060] font-medium mb-1">Teachers</p>
        <SelectMenu
          variant="field"
          label="Choose the teachers"
          multiple
          options={teachers.map((teacher) => ({ value: teacher.id, label: teacher.fullName }))}
          value={teacherIds}
          onChange={setTeacherIds}
          searchPlaceholder="Search teacher"
        />
        <div className="mt-8 flex justify-end gap-3">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving || !classId || !groupNumber}>
            {saving ? "Adding..." : "Add cohort"}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default AddCohortModal;
