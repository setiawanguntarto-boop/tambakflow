import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const devApiKey = (process.env.AQUA_API_KEY || "").trim();
  const aquaProxy = {
    "/api/v1/aqua": {
      target: process.env.ODOO_BASE_URL || process.env.VITE_ODOO_PROXY_TARGET || "http://127.0.0.1:8079",
      changeOrigin: true,
      headers: {
        "X-Odoo-Database": process.env.ODOO_DB || process.env.VITE_ODOO_DB || "shrimp_ledger",
        ...(devApiKey ? { "X-Aqua-Api-Key": devApiKey } : {}),
      },
    },
  };
  return {
    server: {
      host: "::",
      port: 8080,
      proxy: aquaProxy,
    },
    preview: {
      proxy: aquaProxy,
    },
    plugins: [react(), mode === "development" && componentTagger()].filter(Boolean),
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
    },
  };
});
