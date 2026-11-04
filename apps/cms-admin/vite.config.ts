import { defineConfig } from "vitest/config";
import tailwindcss from "@tailwindcss/vite";
export default defineConfig({
  publicDir: process.env.CMS_PROJECT_PUBLIC_DIR || "public",
  plugins: [
    tailwindcss(),
    {
      name: "cms-project-entry",
      transformIndexHtml(html) {
        return process.env.CMS_PROJECT_ENTRY
          ? html.replace(
              "/src/main.tsx",
              "/@fs/" + process.env.CMS_PROJECT_ENTRY.replaceAll("\\", "/"),
            )
          : html;
      },
    },
  ],
  resolve: { dedupe: ["react", "react-dom"] },
  server: {
    host: "127.0.0.1",
    port: 5273,
    strictPort: true,
    fs: { allow: ["../.."] },
    proxy: {
      "/api": {
        target: process.env.CMS_API_TARGET ?? "http://127.0.0.1:4200",
        changeOrigin: false,
      },
    },
  },
  test: { environment: "jsdom", include: ["src/**/*.test.{ts,tsx}"] },
});
