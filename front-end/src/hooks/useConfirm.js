import { useContext } from "react";
import { ConfirmContext } from "../context/confirmContext";

/**
 * Asks the user to confirm an action in a dialog; resolves to true when they
 * confirm. Replaces window.confirm.
 *
 *   const confirm = useConfirm();
 *   if (!(await confirm({ title: "Delete this module?", confirmLabel: "Delete" }))) return;
 *
 * @returns {(options: { title: string, message?: string, confirmLabel?: string, danger?: boolean }) => Promise<boolean>}
 */
const useConfirm = () => useContext(ConfirmContext);

export default useConfirm;
