import ReactDOM from "react-dom/client";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "sonner";
import App from "./App.jsx";
import "./index.css";
import { StateContext } from "./context/StateContext.jsx";
import { queryClient } from "./queries";
import ConfirmProvider from "./components/ui/ConfirmProvider";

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
