import { render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { Toaster } from "sonner";
import ConfirmProvider from "../components/ui/ConfirmProvider";

/** A fresh cache for each test: no retries, nothing shared between tests. */
export const testQueryClient = () =>
  new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } });

/** Shows the current URL, to check where a component navigated. */
export const LocationProbe = () => {
  const location = useLocation();
  return <output data-testid="location">{location.pathname + location.search}</output>;
};

/**
 * Renders `ui` the way the app does: inside a query client, the confirmation
 * dialog host, the toasts and a router opened at `url`. With `path`, the
 * element is mounted on that route, so its params (`:moduleId`...) are set.
 */
export const renderWithProviders = (
  ui,
  { url = "/", path, routes = null, queryClient = testQueryClient() } = {}
) => {
  const user = userEvent.setup();
  const result = render(
    <QueryClientProvider client={queryClient}>
      <ConfirmProvider>
        <MemoryRouter initialEntries={[url]}>
          <Routes>
            <Route path={path ?? "*"} element={ui} />
            {routes}
          </Routes>
          <LocationProbe />
        </MemoryRouter>
        <Toaster />
      </ConfirmProvider>
    </QueryClientProvider>
  );
  return { user, queryClient, ...result };
};

/** An axios-like rejection carrying the API's error body. */
export const apiError = (status, message, errors) =>
  Object.assign(new Error(message), {
    response: { status, data: { status, message, ...(errors && { errors }) } },
  });
