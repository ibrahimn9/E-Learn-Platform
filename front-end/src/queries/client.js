import { QueryClient } from "@tanstack/react-query";

/** A 4xx (bad request, forbidden, not found) will not fix itself: only network errors and 5xx are retried, once. */
const retry = (failureCount, error) =>
  failureCount < 1 && (!error?.response || error.response.status >= 500);

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30 * 1000,
      refetchOnWindowFocus: false,
      retry,
    },
  },
});
