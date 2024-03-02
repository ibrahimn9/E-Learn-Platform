import { useRef } from "react";
import { IoClose } from "react-icons/io5";
import { useTranslation } from "react-i18next";
import useDialog from "../../hooks/useDialog";
import SideNav from "./SideNav";

/**
 * The navigation on small screens: a drawer over the page, opened by the
 * menu button of the top bar. It behaves like a dialog (focus kept inside,
 * Escape or a click beside it closes it); following a link closes it too.
 */
const MobileNav = ({ id, onClose, ...navProps }) => {
  const { t } = useTranslation();
  const panelRef = useRef(null);
  useDialog(panelRef, onClose);

  return (
    // a click beside the drawer closes it (Escape does it from the keyboard)
    <div
      role="presentation"
      className="sm:hidden fixed inset-0 z-[200] bg-[#00194F80]"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <div
        ref={panelRef}
        id={id}
        role="dialog"
        aria-modal="true"
        aria-label={t("Menu")}
        tabIndex={-1}
        className="relative h-full w-[80%] max-w-[300px] bg-surface p-4 pt-6 shadow-xl outline-none"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label={t("Close the menu")}
          className="absolute end-3 top-3 p-1 text-2xl text-darkGray2 rounded hover:text-link focus:outline-none focus-visible:ring-2 focus-visible:ring-blueState"
        >
          <IoClose aria-hidden="true" />
        </button>
        <SideNav {...navProps} />
      </div>
    </div>
  );
};

export default MobileNav;
