import path from "node:path";
import { createRequire } from "node:module";
import { defineConfig } from "vitest/config";

const require = createRequire(import.meta.url);
const frontendDir = path.resolve(__dirname, "frontend");
const frontendReactDir = path.dirname(
  require.resolve("react/package.json", { paths: [frontendDir, __dirname] })
);
const frontendReactDomDir = path.dirname(
  require.resolve("react-dom/package.json", { paths: [frontendDir, __dirname] })
);

export default defineConfig({
  test: {
    coverage: {
      provider: "v8",
      reporter: ["text", "json-summary"],
      include: ["backend/src/**/*.ts", "frontend/src/**/*.{ts,tsx}"],
      exclude: [
        "**/node_modules/**",
        "**/dist/**",
        "**/*.d.ts",
        "**/*.types.ts",
        "**/types.ts",
        "backend/src/server.ts",
        "backend/src/types/**",
        "frontend/src/main.tsx",
        "frontend/src/vite-env.d.ts",
        "frontend/src/types/**",
      ],
    },
    projects: [
      {
        test: {
          name: "backend",
          environment: "node",
          include: ["backend/tests/**/*.test.ts"],
          restoreMocks: true,
        },
      },
      {
        resolve: {
          dedupe: ["react", "react-dom"],
          alias: {
            react: frontendReactDir,
            "react-dom": frontendReactDomDir,
          },
        },
        esbuild: {
          jsx: "automatic",
          jsxImportSource: "react",
        },
        test: {
          name: "frontend",
          environment: "jsdom",
          setupFiles: ["./frontend/tests/setup.ts"],
          include: ["frontend/tests/**/*.test.{ts,tsx}"],
          restoreMocks: true,
        },
      },
    ],
  },
});
