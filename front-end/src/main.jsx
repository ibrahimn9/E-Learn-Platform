import ReactDOM from "react-dom/client";
import { QueryClientProvider } from "@tanstack/react-query";
import App from "./App.jsx";
import "./index.css";
import "./i18n";
import { StateContext } from "./context/StateContext.jsx";
import { queryClient } from "./queries";
import ConfirmProvider from "./components/ui/ConfirmProvider";
import ThemedToaster from "./components/ui/ThemedToaster";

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
      <ThemedToaster />
    </StateContext>
  </QueryClientProvider>
);
