import ReactDOM from "react-dom/client";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "sonner";
import App from "./App.jsx";
import "./index.css";
import { StateContext } from "./context/StateContext.jsx";
import { queryClient } from "./queries";
import ConfirmProvider from "./components/ui/ConfirmProvider";

// After a deploy, a tab opened on the previous version asks for chunks that
// no longer exist: reload once to get the new ones instead of failing.
window.addEventListener("vite:preloadError", (event) => {
  if (sessionStorage.getItem("chunk-reload")) return;
  sessionStorage.setItem("chunk-reload", "1");
  event.preventDefault();
  window.location.reload();
});
window.addEventListener("load", () => sessionStorage.removeItem("chunk-reload"));

ReactDOM.createRoot(document.getElementById("root")).render(
  <QueryClientProvider client={queryClient}>
    <StateContext>
      <ConfirmProvider>
        <App />
      </ConfirmProvider>
      <Toaster position="bottom-right" richColors closeButton duration={4000} />
    </StateContext>
  </QueryClientProvider>
);
