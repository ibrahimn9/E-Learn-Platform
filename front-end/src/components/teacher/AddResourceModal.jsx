import { useId, useState } from "react";
import resourceService from "../../services/resource";
import { RESOURCE_TYPES } from "../../constants/resourceTypes";
import { isSafeHttpUrl } from "../../utils/safeUrl";
import { errorMessage } from "../../utils/apiError";
import { notifySuccess } from "../../utils/notify";
import Modal from "../ui/Modal";
import Alert from "../ui/Alert";
import Button from "../ui/Button";
import TextField, { inputClass } from "../ui/TextField";

/** Shares an external link (a video, a playlist, a website) with a module. */
const AddResourceModal = ({ moduleId, onClose, onCreated }) => {
  const typeId = useId();
  const [description, setDescription] = useState("");
  const [link, setLink] = useState("");
  const [type, setType] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const linkError =
    link && !isSafeHttpUrl(link) ? "The link must start with http:// or https://" : "";

  const save = async (event) => {
    event.preventDefault();
    if (linkError) return;
    setError("");
    setSaving(true);
    try {
      const response = await resourceService.createResource({ moduleId, description, link, type });
      notifySuccess(response.data.message, "Resource added");
      onCreated();
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title="Add a resource" onClose={onClose}>
      <form onSubmit={save}>
        <Alert>{error}</Alert>
        <TextField
          label="Description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="What will students find there?"
          required
        />
        <TextField
          label="Link"
          type="url"
          value={link}
          onChange={(e) => setLink(e.target.value)}
          placeholder="https://"
          error={linkError}
          required
        />
        <label htmlFor={typeId} className="block mt-4 mb-1 font-medium text-[#606060]">
          Type
        </label>
        <select
          id={typeId}
          value={type}
          onChange={(e) => setType(e.target.value)}
          className={inputClass}
          required
        >
          <option value="">Choose a type</option>
          {RESOURCE_TYPES.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <div className="mt-8 flex justify-end gap-3">
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={saving || !description || !link || !type || Boolean(linkError)}
          >
            {saving ? "Adding..." : "Add resource"}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default AddResourceModal;
