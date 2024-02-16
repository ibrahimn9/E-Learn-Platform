import { useState } from "react";
import teacher from "../../services/teacher";
import { DOCUMENT_ACCEPT } from "../../constants/uploads";
import { errorMessage } from "../../utils/apiError";
import { notifySuccess } from "../../utils/notify";
import Modal from "../ui/Modal";
import Alert from "../ui/Alert";
import Button from "../ui/Button";
import TextField, { inputClass } from "../ui/TextField";
import FileField from "../ui/FileField";

const TYPES = [
  { value: "COUR", label: "Lecture" },
  { value: "TD", label: "Tutorial (TD)" },
  { value: "TP", label: "Lab (TP)" },
];

/** Uploads a document (lecture, tutorial or lab) into a chapter. */
const AddDocumentModal = ({ chapter, onClose, onCreated }) => {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState("");
  const [file, setFile] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const save = async (event) => {
    event.preventDefault();
    setError("");
    setSaving(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("title", title);
      formData.append("description", description);
      formData.append("type", type);
      const response = await teacher.insertDocument(chapter.id, formData);
      notifySuccess(response.data.message, "Document added");
      onCreated();
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title={`Add a document to "${chapter.title}"`} onClose={onClose}>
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
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        <div className="mb-4">
          <label htmlFor="document-type" className="text-[#606060] font-medium block mb-1">
            Type
          </label>
          <select
            id="document-type"
            value={type}
            onChange={(e) => setType(e.target.value)}
            className={inputClass}
            required
          >
            <option value="">Choose the type</option>
            {TYPES.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </div>
        <FileField
          label="File"
          accept={DOCUMENT_ACCEPT}
          onFile={setFile}
          hint="PDF, Office, text, image or archive files."
          required
        />
        <div className="mt-8 flex justify-end gap-3">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving || !title || !type || !file}>
            {saving ? "Uploading..." : "Add document"}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default AddDocumentModal;
