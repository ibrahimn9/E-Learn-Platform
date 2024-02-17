import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Modal from "./Modal";
import ConfirmProvider from "./ConfirmProvider";
import useConfirm from "../../hooks/useConfirm";

const Page = ({ onClose = () => {} }) => {
  const [open, setOpen] = useState(false);
  const close = () => {
    onClose();
    setOpen(false);
  };
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Edit module
      </button>
      {open && (
        <Modal title="Edit the module" onClose={close} footer={<button type="button">Save</button>}>
          <label>
            Name <input />
          </label>
        </Modal>
      )}
    </>
  );
};

const openModal = async (props) => {
  const user = userEvent.setup();
  render(<Page {...props} />);
  await user.click(screen.getByRole("button", { name: "Edit module" }));
  return user;
};

describe("Modal", () => {
  it("is a named modal dialog that takes the focus and stops the page scrolling", async () => {
    await openModal();
    const dialog = screen.getByRole("dialog", { name: "Edit the module" });
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(screen.getByLabelText("Name")).toHaveFocus();
    expect(document.body.style.overflow).toBe("hidden");
  });

  it("keeps Tab inside the dialog", async () => {
    const user = await openModal();
    await user.tab();
    expect(screen.getByRole("button", { name: "Save" })).toHaveFocus();
    await user.tab();
    expect(screen.getByLabelText("Name")).toHaveFocus();
    await user.tab({ shift: true });
    expect(screen.getByRole("button", { name: "Save" })).toHaveFocus();
  });

  it("closes on Escape and gives the focus back to its opener", async () => {
    const onClose = vi.fn();
    const user = await openModal({ onClose });
    await user.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Edit module" })).toHaveFocus();
    expect(document.body.style.overflow).toBe("");
  });

  it("closes on a click on the backdrop, not inside the panel", async () => {
    const onClose = vi.fn();
    const user = await openModal({ onClose });
    await user.click(screen.getByLabelText("Name"));
    expect(onClose).not.toHaveBeenCalled();
    await user.click(screen.getByRole("presentation"));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe("useConfirm", () => {
  const DeleteButton = ({ onAnswer }) => {
    const confirm = useConfirm();
    return (
      <button
        type="button"
        onClick={async () =>
          onAnswer(await confirm({ title: "Delete this module?", message: "Its quizzes go too." }))
        }
      >
        Delete module
      </button>
    );
  };

  const setup = () => {
    const onAnswer = vi.fn();
    const user = userEvent.setup();
    render(
      <ConfirmProvider>
        <DeleteButton onAnswer={onAnswer} />
      </ConfirmProvider>
    );
    return { user, onAnswer };
  };

  it("resolves to true when the user confirms", async () => {
    const { user, onAnswer } = setup();
    await user.click(screen.getByRole("button", { name: "Delete module" }));
    const dialog = screen.getByRole("dialog", { name: "Delete this module?" });
    expect(dialog).toHaveTextContent("Its quizzes go too.");
    await user.click(screen.getByRole("button", { name: "Delete" }));
    expect(onAnswer).toHaveBeenCalledWith(true);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it.each([
    ["Cancel", (user) => user.click(screen.getByRole("button", { name: "Cancel" }))],
    ["Escape", (user) => user.keyboard("{Escape}")],
  ])("resolves to false on %s", async (_, dismiss) => {
    const { user, onAnswer } = setup();
    await user.click(screen.getByRole("button", { name: "Delete module" }));
    await dismiss(user);
    expect(onAnswer).toHaveBeenCalledWith(false);
  });
});
