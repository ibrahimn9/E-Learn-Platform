import { useEffect, useRef } from "react";

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Behaviour of a modal panel (dialog or drawer) while it is mounted: it takes
 * the focus and gives it back on close, keeps Tab inside, closes on Escape
 * and stops the page behind from scrolling.
 *
 * @param {import("react").RefObject<HTMLElement>} panelRef
 * @param {() => void} onClose
 */
const useDialog = (panelRef, onClose) => {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const opener = document.activeElement;
    const panel = panelRef.current;
    const firstItem = /** @type {HTMLElement | null} */ (panel.querySelector(FOCUSABLE));
    (firstItem ?? panel).focus();

    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        onCloseRef.current();
        return;
      }
      if (event.key !== "Tab") return;
      const items = /** @type {HTMLElement[]} */ ([...panel.querySelectorAll(FOCUSABLE)]);
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = overflow;
      if (opener instanceof HTMLElement) opener.focus();
    };
  }, [panelRef]);
};

export default useDialog;
