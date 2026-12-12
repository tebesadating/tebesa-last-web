import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  // "@site/jsx" is React plus translation (src/jsx)
  plugins: [react({ jsxImportSource: "@site/jsx" }), tailwindcss()],
  resolve: { alias: { "@site/jsx": fileURLToPath(new URL("./src/jsx", import.meta.url)) } },
  server: { port: 5190, strictPort: true },
});
