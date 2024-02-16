import { useState } from "react";
import cohortService from "../services/cohort";
import { errorMessage } from "../utils/apiError";
import { notifySuccess } from "../utils/notify";
import Modal from "./ui/Modal";
import Alert from "./ui/Alert";
import Button from "./ui/Button";
import TextField from "./ui/TextField";
import SelectMenu from "./ui/SelectMenu";

/** Edits a cohort's group number and its teachers. */
const EditCohortModal = ({ cohort, teachers, onClose, onSaved }) => {
  const [groupNumber, setGroupNumber] = useState(String(cohort.groupNumber));
  const [teacherIds, setTeacherIds] = useState(cohort.teachers ?? []);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const save = async (event) => {
    event.preventDefault();
    setError("");
    setSaving(true);
    try {
      const response = await cohortService.editCohort(cohort.id, {
        groupNumber: Number(groupNumber),
        teachers: teacherIds,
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
    <Modal title={`Edit ${cohort.name} group ${cohort.groupNumber}`} onClose={onClose}>
      <form onSubmit={save}>
        <Alert>{error}</Alert>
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
          <Button type="submit" disabled={saving || !groupNumber}>
            {saving ? "Saving..." : "Save changes"}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default EditCohortModal;
