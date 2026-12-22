import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const here = (p) => path.resolve(import.meta.dirname, p);

// Runs the real CareerFlow screens (../app) without a server:
// the data client and the few Next.js pieces they use are swapped for browser versions.
export default defineConfig({
  base: process.env.BASE_PATH || "/",
  plugins: [react(), tailwindcss()],
  css: { postcss: {} }, // don't pick up the Next.js app's PostCSS config
  resolve: {
    alias: [
      { find: "@/lib/trpc/client", replacement: here("src/fakeTrpc.js") },
      { find: "next/link", replacement: here("src/router.jsx") },
      { find: "next/navigation", replacement: here("src/router.jsx") },
      { find: /^@\//, replacement: `${here("..")}/` },
    ],
    // The screens live outside this folder, so point their packages at this one's node_modules
    dedupe: ["react", "react-dom", "lucide-react"],
  },
});
