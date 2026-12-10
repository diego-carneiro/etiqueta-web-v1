import path from "path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  esbuild:
    mode === "production"
      ? {
          // Remove logs de depuração do build de produção: eles já expuseram
          // o JWT e dados de clientes no console do navegador.
          pure: [
            "console.log",
            "console.info",
            "console.debug",
            "console.trace",
          ],
          drop: ["debugger"],
        }
      : undefined,
}));
