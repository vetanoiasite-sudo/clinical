import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath, URL } from "node:url";

// Local API (api/NewGarasClinicalAPI -> GarasClinicalDemo database, restored
// from database/GarasClinicalDemo.bak). `npm run dev` talks to it unless
// VITE_API_URL is set (env var or web/.env*). Production builds are untouched
// and keep lib/api/client.ts's default host.
const LOCAL_API_URL = "http://localhost:5256";

// The "@" alias maps to the project root, matching the tsconfig paths ("@/*": ["./*"]).
export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, fileURLToPath(new URL("./", import.meta.url)), "VITE_");
  const useLocalApi = command === "serve" && !env.VITE_API_URL;

  return {
    plugins: [react()],
    resolve: {
      alias: { "@": fileURLToPath(new URL("./", import.meta.url)) },
    },
    define: useLocalApi ? { "import.meta.env.VITE_API_URL": JSON.stringify(LOCAL_API_URL) } : {},
    // host: listen on every interface, not just the IPv6 loopback Vite defaults to.
    // port: 3001 by default (one above the Transportation panel's 3000) so both
    // projects can run side by side; honours PORT when set.
    server: { port: Number(process.env.PORT) || 3001, host: true },
  };
});
