import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import svgrPlugin from "vite-plugin-svgr";
import viteTsconfigPaths from "vite-tsconfig-paths";

// Where the dev server sends API requests. docker-compose.yml points it at the
// server container.
const apiProxyTarget = process.env.API_PROXY_TARGET || "http://localhost:5001";

export default defineConfig({
  base: "/",
  resolve: { tsconfigPaths: true },
  plugins: [
    svgrPlugin(),
    react({
      jsxImportSource: "@emotion/react",
      babel: {
        plugins: ["@emotion/babel-plugin"]
      }
    }),
    viteTsconfigPaths()
  ],
  define: {
    global: {}
  },
  build: {
    rollupOptions: {
      input: {
        main: "./index.html",
        app: "/src/index.jsx"
      }
    }
  },
  server: {
    // this ensures that the browser opens upon server start
    open: true,
    // this sets a default port to 3000
    port: 3000,
    host: true,
    // File change events don't reach containers through bind mounts from
    // Windows, so docker-compose.yml turns on polling
    watch: { usePolling: process.env.VITE_USE_POLLING === "true" },
    proxy: {
      "/api": {
        target: apiProxyTarget,
        changeOrigin: true,
        secure: false
      },
      "/api-docs": {
        target: apiProxyTarget,
        changeOrigin: true,
        secure: false
      },
      "/api-docs.json": {
        target: apiProxyTarget,
        changeOrigin: true,
        secure: false
      }
    }
  }
});
