// @ts-check
import { defineConfig } from "astro/config";
import react from "@astrojs/react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  site: "https://edwinvargas.dev",
  // keep whitespace between inline elements exactly as written
  compressHTML: false,
  integrations: [react()],
  vite: {
    plugins: [tailwindcss()],
  },
});
