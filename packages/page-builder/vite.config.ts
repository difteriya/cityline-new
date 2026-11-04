import { defineConfig } from "vite";
export default defineConfig({
  server: { host: "127.0.0.1", port: 5373, strictPort: true },
  build: { outDir: "preview-dist" },
});
