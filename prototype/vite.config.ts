import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// GitHub Pages: derleme çıktısı depo kökündeki docs/prototip klasörüne yazılır.
export default defineConfig({
  plugins: [react()],
  base: "./",
  build: { outDir: "../docs/prototip", emptyOutDir: true },
});
