import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// base relatif supaya hasil build bisa dibuka di GitHub Pages
export default defineConfig({ base: "./", plugins: [react(), tailwindcss()] });
