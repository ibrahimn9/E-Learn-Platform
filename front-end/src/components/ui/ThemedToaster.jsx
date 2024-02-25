import { Toaster } from "sonner";
import useTheme from "../../hooks/useTheme";

/** The app's toasts, in the light or dark theme. */
const ThemedToaster = () => {
  const { theme } = useTheme();
  return <Toaster theme={theme} position="bottom-right" richColors closeButton duration={4000} />;
};

export default ThemedToaster;
