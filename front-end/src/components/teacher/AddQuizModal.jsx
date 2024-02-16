import { useState } from "react";
import quizService from "../../services/quiz";
import { errorMessage } from "../../utils/apiError";
import { notifySuccess } from "../../utils/notify";
import Modal from "../ui/Modal";
import Alert from "../ui/Alert";
import Button from "../ui/Button";
import TextField from "../ui/TextField";

/** Creates a quiz in a module: name, duration in minutes and deadline. */
const AddQuizModal = ({ moduleId, onClose, onCreated }) => {
  const [name, setName] = useState("");
  const [duration, setDuration] = useState("");
  const [endTime, setEndTime] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const save = async (event) => {
    event.preventDefault();
    setError("");
    setSaving(true);
    try {
      const response = await quizService.createQuiz({
        quizName: name,
        moduleId,
        duration: Number(duration),
        // datetime-local has no time zone: send the absolute instant
        endTime: new Date(endTime).toISOString(),
      });
      notifySuccess(response.data.message, "Quiz created");
      onCreated();
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title="Add a quiz" onClose={onClose}>
      <form onSubmit={save}>
        <Alert>{error}</Alert>
        <TextField label="Name" value={name} onChange={(e) => setName(e.target.value)} required />
        <TextField
          label="Duration (minutes)"
          type="number"
          min={1}
          value={duration}
          onChange={(e) => setDuration(e.target.value)}
          required
        />
        <TextField
          label="Deadline"
          type="datetime-local"
          value={endTime}
          onChange={(e) => setEndTime(e.target.value)}
          required
        />
        <div className="mt-8 flex justify-end gap-3">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving || !name || !duration || !endTime}>
            {saving ? "Adding..." : "Add quiz"}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default AddQuizModal;
