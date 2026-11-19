/* The app's single QueryClient.
 *
 * Created at module scope, not inside a component: LocaleLayout remounts when the
 * :locale segment changes, and a client created in there would take the whole cache
 * with it on every language switch.
 *
 * Nothing here replaces lib/api/client.ts or lib/services/* — those stay the fetch
 * layer and Query only calls them. That also means the global progress bar keeps
 * working untouched: requestStarted/requestEnded live inside `request()`, so every
 * query still drives the overlay. */
import { QueryClient } from "@tanstack/react-query";
import { ApiError } from "@/lib/api/client";

/** Retrying a business error is pointless — the backend will reject it again the
 *  same way, and a session-expiry code has already bounced the user to /login by
 *  the time we get here (see client.ts `isSessionExpired`). Only a failed
 *  connection is worth another attempt. */
function retryOnlyNetwork(failureCount: number, error: unknown): boolean {
  if (!(error instanceof ApiError)) return false;
  return error.code === "network" && failureCount < 2;
}

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: retryOnlyNetwork,
      /* Data stays fresh for half a minute. This is what removes the blank screen
         on back-navigation: the cached rows paint immediately and a refresh runs
         behind them only if they have gone stale. */
      staleTime: 30_000,
      /* Off by default, deliberately. Several endpoints on this backend are heavy
         — AccountsAllRoundsForSupplier is asked for 500 rows at a time, and
         getAllTransportationRoute for 1000 — so refetching every time the user
         tabs back would cost far more than it is worth. A screen that genuinely
         needs live data can turn it on per query. */
      refetchOnWindowFocus: false,
    },
    mutations: {
      retry: false,
    },
  },
});
