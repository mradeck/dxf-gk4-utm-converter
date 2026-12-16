import catalog from "./catalog.json" with { type: "json" };
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
export default defineConfig({
  plugins: [
    react(),
    {
      name: "cad-catalog",
      generateBundle() {
        this.emitFile({
          type: "asset",
          fileName: "catalog.json",
          source: JSON.stringify(catalog),
        });
      },
    },
  ],
});
