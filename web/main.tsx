import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router-dom";
import { QueryClientProvider } from "@tanstack/react-query";
import { router } from "@/App";
import { queryClient } from "@/lib/query/client";
import "@/styles/globals.css";

/* Query sits ABOVE the router: the cache has to outlive a route change, which is
   the whole point — navigating back to a list paints it from cache instead of
   going blank while it refetches. */
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
);

/* Dismiss the boot splash from index.html once the app has actually painted.

   Two frames, not one: `render` only schedules the work, so a single rAF can
   still fire before React has committed and the user gets a blank flash between
   the splash going and the app arriving. The fade is CSS; the node is removed
   after it so nothing invisible keeps sitting on top of the page. */
const boot = document.getElementById("boot");
if (boot) {
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      boot.style.opacity = "0";
      boot.addEventListener("transitionend", () => boot.remove(), { once: true });
      // Fallback: if the transition never fires (reduced motion, background tab)
      setTimeout(() => boot.remove(), 600);
    }),
  );
}
