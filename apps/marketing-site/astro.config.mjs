// @ts-check
import { defineConfig } from "astro/config";

import tailwindcss from "@tailwindcss/vite";

import icon from "astro-icon";

import react from "@astrojs/react";
import sitemap from "@astrojs/sitemap"

// https://astro.build/config
export default defineConfig({
  site: "https://zkgenomics.xyz",

  integrations: [
    icon({
      iconDir: "src/assets/icons",
    }),
    react({
      include: ["**/react/*"],
    }),
    sitemap()
  ],

  image: {
    service: { entrypoint: 'astro/assets/services/noop' }
  },

  vite: {
    plugins: [tailwindcss()],
  },
});
