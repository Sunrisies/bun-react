import path from "node:path"
import tailwindcss from "@tailwindcss/vite"
import { TanStackRouterVite } from "@tanstack/router-plugin/vite"
import react from "@vitejs/plugin-react"
import { visualizer } from "rollup-plugin-visualizer"
import { defineConfig } from "vite"
import viteCompression from "vite-plugin-compression"

// https://vite.dev/config/
// `vite build --mode analyze` 时生成 stats.html 第三方库分析
export default defineConfig(({ mode }) => ({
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
    ...(mode === "analyze"
      ? [
          visualizer({
            filename: "stats.html",
            template: "treemap",
            gzipSize: true,
            brotliSize: true,
            open: true,
            title: "sunrise-react bundle analysis",
          }),
        ]
      : []),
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
      "@": path.resolve(import.meta.dirname, "./src"),
    },
  },
  build: {
    target: "es2020",
    minify: "oxc",
    sourcemap: false,
    cssCodeSplit: true,
    chunkSizeWarningLimit: 1000,
    // Vite 8 / Rolldown：用 codeSplitting 分组，避免 manualChunks 旧语义
    rolldownOptions: {
      output: {
        hoistTransitiveImports: false,
        chunkFileNames: "js/[name]-[hash].js",
        entryFileNames: "js/[name]-[hash].js",
        assetFileNames: "[ext]/[name]-[hash].[ext]",
        codeSplitting: {
          groups: [
            {
              // 虚拟模块 / preload / CJS interop helper 必须最先归入 vendor，
              // 否则会落到 pdf 等重型包里，被入口静态依赖
              name: "vendor",
              test: (id: string) => {
                const clean = id.split("?")[0].replace(/^\0/, "")
                return (
                  id.includes("\0") ||
                  id.includes("commonjs") ||
                  id.includes("preload") ||
                  id.includes("vite/") ||
                  /[/\\]node_modules[/\\]tslib([/\\]|$)/.test(clean)
                )
              },
            },
            {
              name: "react-vendor",
              test: /[/\\]node_modules[/\\](react|react-dom|scheduler)([/\\]|$)/,
            },
            {
              name: "router",
              test: /[/\\]node_modules[/\\]@tanstack[/\\]/,
            },
            {
              name: "ui",
              test: /[/\\]node_modules[/\\](@radix-ui|radix-ui|@floating-ui|aria-hidden|react-remove-scroll|react-remove-scroll-bar|react-style-singleton|get-nonce|use-callback-ref|use-sidecar|use-sync-external-store|tiny-invariant|tiny-warning|detect-node-es|tslib|goober)([/\\]|$)/,
            },
            {
              name: "pdf",
              test: /[/\\]node_modules[/\\](pdf-lib|pdfjs-dist)([/\\]|$)/,
            },
            {
              name: "ffmpeg",
              test: /[/\\]node_modules[/\\]@ffmpeg[/\\]/,
            },
            {
              name: "mqtt",
              test: /[/\\]node_modules[/\\]mqtt([/_-]|$)/,
            },
            {
              name: "docx",
              test: /[/\\]node_modules[/\\]docx([/_-]|$)/,
            },
            {
              name: "zip",
              test: /[/\\]node_modules[/\\]jszip([/_-]|$)/,
            },
            {
              name: "sass",
              test: /[/\\]node_modules[/\\](sass|immutable)([/_-]|$)/,
            },
            {
              name: "map",
              test: /[/\\]node_modules[/\\](leaflet|leaflet\.chinatmsproviders)([/\\]|$)/,
            },
            {
              name: "image",
              test: /[/\\]node_modules[/\\](jspdf|html2canvas)([/\\]|$)/,
            },
            {
              // 首屏公共小库
              name: "vendor",
              test: (id: string) => {
                const clean = id.split("?")[0].replace(/^\0/, "")
                if (
                  /[/\\]node_modules[/\\](clsx|tailwind-merge|class-variance-authority|sonner|lucide-react|tslib|csstype|style-to-js|inline-style-parser|diff|marked|js-yaml|qrcode|dijkstrajs|pngjs|encode-utf8)([/\\]|$)/.test(
                    clean,
                  )
                ) {
                  return true
                }
                // 虚拟模块 / helper
                return (
                  id.includes("vite/preload") ||
                  id.includes("commonjsHelpers") ||
                  id.includes("rollupPluginBabelHelpers")
                )
              },
            },
            {
              // Only the Markdown PDF exporter needs the text layout engine.
              name: "markdown-pdf",
              test: /[/\\]node_modules[/\\](pdfmake|html-to-pdfmake)([/\\]|$)/,
            },
            {
              name: "misc",
              test: /[/\\]node_modules[/\\]/,
            },
          ],
        },
      },
    },
  },
  optimizeDeps: {
    exclude: ["@ffmpeg/ffmpeg", "@ffmpeg/util"],
    include: ["react", "react-dom"],
  },
}))
