import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
    proxy: {
      "/api/v1/aqua": {
        target: process.env.VITE_ODOO_PROXY_TARGET || "http://localhost:8079",
        changeOrigin: true,
        headers: {
          "X-Odoo-Database": process.env.VITE_ODOO_DB || "shrimp_ledger",
        },
      },
    },
  },
  plugins: [react(), mode === "development" && componentTagger()].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
