// Vite settings for the app. Requests to /api are passed on to the Express server,
// so the browser only ever talks to one address.
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true, // fail clearly rather than quietly moving to another address
    proxy: { "/api": "http://127.0.0.1:3001" },
  },
});
