import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "jsdom",
    setupFiles: ["tests/setup.ts"],
    globals: true,
    exclude: ["**/node_modules/**", "tests/integration/**"],
    coverage: {
      provider: "v8",
      include: ["src/**/*.ts"],
      exclude: ["src/popup/popup.html"],
      thresholds: {
        lines: 80,
        functions: 80,
        branches: 80,
        statements: 80,
      },
      reporter: ["text", "html"],
    },
  },
  define: {
    "import.meta.env.VITE_TMDB_API_KEY": JSON.stringify("test-api-key"),
  },
});
