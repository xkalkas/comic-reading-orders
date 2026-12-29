import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// The port is fixed because the browser keeps saved progress per address.
export default defineConfig({
  plugins: [react()],
  server: { port: 5173, strictPort: true, open: true },
  preview: { port: 5173, strictPort: true },
});
