import { defineConfig } from "vite";

// base "./" lets the built site live in any folder on any web server.
export default defineConfig({
  base: "./",
  build: { target: "es2022" },
});
