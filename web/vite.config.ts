import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath, URL } from "node:url";

// The "@" alias maps to the project root, matching the tsconfig paths ("@/*": ["./*"]).
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { "@": fileURLToPath(new URL("./", import.meta.url)) },
  },
  // host: listen on every interface, not just the IPv6 loopback Vite defaults to.
  // port: 3001 by default (one above the Transportation panel's 3000) so both
  // projects can run side by side; honours PORT when set.
  server: { port: Number(process.env.PORT) || 3001, host: true },
});
