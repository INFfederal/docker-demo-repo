import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    host: "0.0.0.0", // needed so the dev server is reachable from outside the container
    port: 5173,
    watch: { usePolling: true }, // makes hot reload work with bind mounts on Windows/Mac
  },
});
