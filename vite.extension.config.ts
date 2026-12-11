import path from "path";
import { fileURLToPath } from "url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Chrome extensions cannot execute the inline bundled script that the
 * single-file web build produces (Manifest V3 CSP). This config builds a
 * regular, CSP-safe unpacked extension into dist-extension/.
 *
 *   npx vite build --config vite.extension.config.ts
 */
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
  build: {
    outDir: "dist-extension",
    emptyOutDir: true,
    target: "chrome102",
    sourcemap: false,
  },
});
