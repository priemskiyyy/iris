import { defineConfig } from "tsdown";

export default defineConfig({
  entry: ["src/index.ts"],
  format: ["esm"],
  target: "es2022",
  platform: "node",
  fixedExtension: false,
  dts: true,
  unbundle: true,
  clean: true,
  sourcemap: true,
});
