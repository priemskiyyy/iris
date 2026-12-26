import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";
import type { Plugin } from "vitest/config";

// A specifier like `src/utils/Iris` belongs to the package whose `/src/` folder holds the importer.
const sources: Plugin = {
  name: "iris-package-sources",
  enforce: "pre",
  resolveId(specifier, importer) {
    if (!specifier.startsWith("src/") || importer === undefined) {
      return null;
    }

    const boundary = importer.lastIndexOf("/src/");

    if (boundary < 0) {
      return null;
    }

    const base = `${importer.slice(0, boundary)}/${specifier}`;

    for (const extension of [".ts", ".tsx"]) {
      if (existsSync(base + extension)) {
        return base + extension;
      }
    }

    return null;
  },
};

const locate = (file: string) =>
  fileURLToPath(new URL(`packages/core/src/${file}`, import.meta.url));

export default defineConfig({
  plugins: [sources],
  resolve: {
    // The packages are tested with the source of the core, so no old build hides a mistake.
    alias: [
      { find: /^@priemskiy{3}\/iris$/, replacement: locate("index.ts") },
      { find: /^@priemskiy{3}\/iris\/mock$/, replacement: locate("mock.ts") },
      {
        find: /^@priemskiy{3}\/iris\/testing$/,
        replacement: locate("testing.ts"),
      },
      {
        find: /^@priemskiy{3}\/iris-react$/,
        replacement: fileURLToPath(
          new URL("packages/react/src/index.ts", import.meta.url),
        ),
      },
      // What React Native draws on a phone, this draws in a page. It is not the phone.
      { find: /^react-native$/, replacement: "react-native-web" },
    ],
    dedupe: ["react", "react-dom"],
  },
  test: {
    globals: false,
    allowOnly: false,
    restoreMocks: true,
    include: ["packages/**/src/**/*.test.{ts,tsx}"],
  },
});
