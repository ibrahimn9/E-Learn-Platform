import ReactDOM from "react-dom/client";
import { QueryClientProvider } from "@tanstack/react-query";
import App from "./App.jsx";
import "./index.css";
import { StateContext } from "./context/StateContext.jsx";
import { queryClient } from "./queries";

ReactDOM.createRoot(document.getElementById("root")).render(
  <QueryClientProvider client={queryClient}>
    <StateContext>
      <App />
    </StateContext>
  </QueryClientProvider>
);
