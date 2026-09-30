import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import { TanStackRouterVite } from "@tanstack/router-plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import viteCompression from "vite-plugin-compression";

// https://vite.dev/config/
export default defineConfig({
  base: "./",
  plugins: [
    TanStackRouterVite({ target: "react", autoCodeSplitting: true }),
    react(),
    tailwindcss(),
    viteCompression({
      verbose: false,
      disable: false,
      threshold: 10240,
      algorithm: "brotliCompress",
      ext: ".br",
      deleteOriginFile: false,
    }),
  ],
  server: {
    open: true,
    port: 12002,
    host: "0.0.0.0",
    headers: {
      "Cross-Origin-Opener-Policy": "same-origin",
      "Cross-Origin-Embedder-Policy": "require-corp",
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    target: "es2020",
    minify: "esbuild",
    sourcemap: false,
    cssCodeSplit: true,
    chunkSizeWarningLimit: 1000,
    rollupOptions: {
      output: {
        // 不要把依赖的依赖也写进每个 chunk，减少无用静态边
        hoistTransitiveImports: false,
        chunkFileNames: "js/[name]-[hash].js",
        entryFileNames: "js/[name]-[hash].js",
        assetFileNames: "[ext]/[name]-[hash].[ext]",
        manualChunks(id) {
          // 去掉 rollup/commonjs 的 \0 前缀和 ?commonjs-* 查询，再按真实包名分包
          const cleanId = id.split("?")[0].replace(/^\0/, "");

          // Vite preload helper 等纯虚拟模块 → vendor
          if (
            id.includes("vite/preload") ||
            id.includes("commonjsHelpers") ||
            id.includes("rollupPluginBabelHelpers")
          ) {
            return "vendor";
          }

          const isNodeModules = /[/\\]node_modules[/\\]/.test(cleanId);
          if (!isNodeModules) {
            return;
          }
          // 精确匹配 react / react-dom / scheduler
          if (
            /[/\\]node_modules[/\\](react|react-dom|scheduler)([/\\]|$)/.test(
              cleanId
            )
          ) {
            return "react-vendor";
          }
          if (cleanId.includes("@tanstack")) {
            return "router";
          }
          if (cleanId.includes("radix-ui") || cleanId.includes("@radix-ui")) {
            return "ui";
          }
          // radix / floating-ui 依赖树必须和 UI 同包，否则会把 misc 拖进首屏
          if (
            /[/\\]node_modules[/\\](@floating-ui|aria-hidden|react-remove-scroll|react-remove-scroll-bar|react-style-singleton|get-nonce|use-callback-ref|use-sidecar|use-sync-external-store|tiny-invariant|tiny-warning|detect-node-es|tslib|goober)([/\\]|$)/.test(
              cleanId
            )
          ) {
            return "ui";
          }
          // 重型库独立成包，只被对应懒加载页面引用
          if (/[/\\]node_modules[/\\](pdf-lib|pdfjs-dist)([/\\]|$)/.test(cleanId)) {
            return "pdf";
          }
          if (/[/\\]node_modules[/\\]@ffmpeg([/\\]|$)/.test(cleanId)) {
            return "ffmpeg";
          }
          if (/[/\\]node_modules[/\\]mqtt([/_-]|$)/.test(cleanId)) {
            return "mqtt";
          }
          if (/[/\\]node_modules[/\\]docx([/_-]|$)/.test(cleanId)) {
            return "docx";
          }
          if (/[/\\]node_modules[/\\]jszip([/_-]|$)/.test(cleanId)) {
            return "zip";
          }
          if (/[/\\]node_modules[/\\]sass([/_-]|$)/.test(cleanId)) {
            return "sass";
          }
          if (/[/\\]node_modules[/\\]immutable([/_-]|$)/.test(cleanId)) {
            return "sass";
          }
          if (
            /[/\\]node_modules[/\\](leaflet|react-leaflet|leaflet\.chinatmsproviders)([/\\]|$)/.test(
              cleanId
            )
          ) {
            return "map";
          }
          if (/[/\\]node_modules[/\\](jspdf|html2canvas)([/\\]|$)/.test(cleanId)) {
            return "image";
          }
          // 首屏/UI 公共小库进 vendor；其余 node_modules 进 misc
          // qrcode → dijkstrajs 等依赖也要进 vendor，否则会把整个 misc 拖进首屏
          if (
            /[/\\]node_modules[/\\](clsx|tailwind-merge|class-variance-authority|sonner|lucide-react|tslib|csstype|style-to-js|inline-style-parser|diff|marked|js-yaml|exif-js|qrcode|dijkstrajs|pngjs|encode-utf8)([/\\]|$)/.test(
              cleanId
            )
          ) {
            return "vendor";
          }
          return "misc";
        },
      },
    },
  },
  optimizeDeps: {
    exclude: ["@ffmpeg/ffmpeg", "@ffmpeg/util"],
    include: ["react", "react-dom"],
  },
});
