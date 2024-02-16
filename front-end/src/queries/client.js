import { QueryCache, QueryClient } from "@tanstack/react-query";
import { notifyError } from "../utils/notify";

/** A 4xx (bad request, forbidden, not found) will not fix itself: only network errors and 5xx are retried, once. */
const retry = (failureCount, error) =>
  failureCount < 1 && (!error?.response || error.response.status >= 500);

export const queryClient = new QueryClient({
  queryCache: new QueryCache({
    // a first load shows its error in the page (QueryState); a background
    // refresh that fails while older data is on screen only gets a toast
    onError: (error, query) => {
      if (query.state.data !== undefined) {
        notifyError(error, "The latest data could not be loaded.");
      }
    },
  }),
  defaultOptions: {
    queries: {
      staleTime: 30 * 1000,
      refetchOnWindowFocus: false,
      retry,
    },
  },
});
