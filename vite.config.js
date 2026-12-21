import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
export default defineConfig({
  define: {
    __BROWSER_DEMO__: JSON.stringify(
      Boolean(process.env.VERCEL && !process.env.MONGODB_URI),
    ),
  },
  plugins: [react()],
  server: { proxy: { "/api": "http://127.0.0.1:3000" } },
});
