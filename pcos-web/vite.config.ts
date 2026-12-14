import { defineConfig } from "vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import tsconfigPaths from "vite-tsconfig-paths";
import { nitro } from "nitro/vite";

const isGitHubPages = process.env.GITHUB_PAGES === "true";
const basePath = process.env.VITE_BASE_PATH || "/";

// Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
// @cloudflare/vite-plugin builds from this — wrangler.jsonc main alone is insufficient.
export default defineConfig({
  base: basePath,
  plugins: [
    tsconfigPaths(),
    tailwindcss(),
    tanstackStart({
      server: { entry: "server" },
      ...(isGitHubPages ? { spa: { enabled: true } } : {}),
    }),
    ...(isGitHubPages
      ? []
      : [
          nitro({
            preset: "vercel",
          }),
        ]),
    viteReact(),
  ],
});
