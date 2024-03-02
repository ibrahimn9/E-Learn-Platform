import { useCallback, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ConfirmContext } from "../../context/confirmContext";
import Modal from "./Modal";
import Button from "./Button";

/**
 * Hosts the confirmation dialog used through `useConfirm()`. The button
 * label is translated here; the title and message come translated.
 */
const ConfirmProvider = ({ children }) => {
  const { t } = useTranslation();
  const [request, setRequest] = useState(null);
  const resolveRef = useRef(null);

  const confirm = useCallback(
    (options) =>
      new Promise((resolve) => {
        resolveRef.current = resolve;
        setRequest({ danger: true, confirmLabel: "Delete", ...options });
      }),
    []
  );

  const answer = (value) => {
    resolveRef.current?.(value);
    resolveRef.current = null;
    setRequest(null);
  };

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {request && (
        <Modal
          title={request.title}
          size="sm"
          onClose={() => answer(false)}
          footer={
            <>
              <Button variant="ghost" onClick={() => answer(false)}>
                {t("Cancel")}
              </Button>
              <Button variant={request.danger ? "danger" : "primary"} onClick={() => answer(true)}>
                {t(request.confirmLabel)}
              </Button>
            </>
          }
        >
          {request.message && <p className="text-darkGray2">{request.message}</p>}
        </Modal>
      )}
    </ConfirmContext.Provider>
  );
};

export default ConfirmProvider;
