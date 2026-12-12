import { reactRouter } from "@react-router/dev/vite";
import { cloudflare } from "@cloudflare/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";
import path from "path";

export default defineConfig(({ command, mode }) => ({
  plugins: [
    cloudflare({
      viteEnvironment: { name: "ssr" },
      ...(command === "serve" && mode !== "remote"
        ? {
            config: {
              vars: {
                API_URL: "http://127.0.0.1:8787",
                MEDIA_URL: "http://127.0.0.1:8787/images",
              },
              services: [],
            },
          }
        : {}),
    }),
    tailwindcss(),
    reactRouter(),
  ],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./app"),
    },
  },
  server: {
    port: 5174,
  },
}));
