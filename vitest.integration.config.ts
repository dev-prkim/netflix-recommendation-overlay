import { defineConfig } from "vitest/config";
import { loadEnv } from "vite";

// 실제 .env 파일에서 키를 읽어 통합 테스트에 주입
const env = loadEnv("test", process.cwd(), "");

export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/integration/**/*.test.ts"],
    testTimeout: 10000,
  },
  define: {
    "import.meta.env.VITE_TMDB_API_KEY": JSON.stringify(env.VITE_TMDB_API_KEY),
  },
});
