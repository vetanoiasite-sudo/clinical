/* A count of in-flight API calls, so one indicator can cover every screen.

   The boot splash in index.html only paints on a hard load, and the app always
   lands on the dashboard — so it looked like loading "only worked there". And
   only six of the twenty pages pass `loading` to their table, so most screens
   showed nothing at all while they fetched.

   Hooking the count into the API client instead of into each page means a screen
   added later is covered without remembering to wire anything. */

let active = 0;

type Listener = (active: number) => void;
const listeners = new Set<Listener>();

function emit() {
  for (const fn of listeners) fn(active);
}

/** Called by the API client when a request starts. */
export function requestStarted(): void {
  active++;
  emit();
}

/** Called when a request settles — success or failure alike. */
export function requestEnded(): void {
  // Never below zero: a mismatched pair would otherwise wedge the bar on-screen
  active = Math.max(0, active - 1);
  emit();
}

/** Subscribe to the in-flight count. Returns an unsubscribe function. */
export function onProgress(fn: Listener): () => void {
  listeners.add(fn);
  fn(active); // seed with the current state, so a late mount is not left blank
  return () => listeners.delete(fn);
}
