import { useState } from "react";
import moocService from "../../services/mooc";
import { VIDEO_ACCEPT } from "../../constants/uploads";
import { errorMessage } from "../../utils/apiError";
import { notifySuccess } from "../../utils/notify";
import Modal from "../ui/Modal";
import Alert from "../ui/Alert";
import Button from "../ui/Button";
import TextField from "../ui/TextField";
import FileField from "../ui/FileField";

/** Uploads a video to a module; the server transcodes it in the background. */
const AddMoocModal = ({ moduleId, onClose, onCreated }) => {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [file, setFile] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const save = async (event) => {
    event.preventDefault();
    setError("");
    setSaving(true);
    try {
      const formData = new FormData();
      formData.append("mooc", file);
      formData.append("videoTitle", title);
      formData.append("videoDescription", description);
      formData.append("moduleId", moduleId);
      const response = await moocService.insertMooc(formData);
      notifySuccess(response.data.message, "Video uploaded");
      onCreated();
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title="Add a video" onClose={onClose}>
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
          required
        />
        <FileField
          label="Video"
          accept={VIDEO_ACCEPT}
          onFile={setFile}
          hint="MP4, WebM, MKV, MOV or AVI. It is available once processed, usually within a minute."
          required
        />
        <div className="mt-8 flex justify-end gap-3">
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving || !title || !description || !file}>
            {saving ? "Uploading..." : "Upload video"}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default AddMoocModal;
