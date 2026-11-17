import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  base: process.env.NODE_ENV === "production" ? "/mdb-studio/" : "/",
  plugins: [react()],
  server: { port: 5179, strictPort: true },
  preview: { host: "127.0.0.1", port: 5179, strictPort: true },
});
