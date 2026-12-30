import { defineConfig } from "vitest/config"
import path from "node:path"

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  test: {
    include: ["src/**/*.test.{ts,tsx}"],
    environment: "node",
    coverage: {
      provider: "v8",
      include: ["src/lib/markdownPdf.ts", "src/lib/utils.ts"],
      reportsDirectory: "reports/coverage",
      reporter: ["text", "html", "json-summary"],
    },
  },
})
