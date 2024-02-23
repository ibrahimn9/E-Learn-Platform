import { useId, useRef } from "react";
import useDialog from "../../hooks/useDialog";

/**
 * A dialog over the page. It is announced as a modal dialog, takes the focus
 * when it opens and gives it back when it closes, keeps Tab inside, and
 * closes on Escape or a click on the backdrop.
 */
const Modal = ({ title, onClose, children, footer, size = "md" }) => {
  const titleId = useId();
  const panelRef = useRef(null);
  useDialog(panelRef, onClose);

  const width = { sm: "md:w-[420px]", md: "md:w-[560px]", lg: "md:w-[720px]" }[size];

  return (
    // a click on the backdrop closes the dialog (Escape does it from the keyboard)
    <div
      role="presentation"
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#00194F80] p-4"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={`bg-surface rounded-md w-full ${width} max-h-[90vh] overflow-y-auto p-6 md:p-8 outline-none`}
      >
        <h2 id={titleId} className="text-2xl font-bold text-primary mb-4">
          {title}
        </h2>
        {children}
        {footer && <div className="mt-6 flex items-center justify-end gap-3">{footer}</div>}
      </div>
    </div>
  );
};

export default Modal;
