import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      // During local dev, forward /api to `vercel dev` (run on port 3000)
      "/api": "http://localhost:3000",
    },
  },
});
