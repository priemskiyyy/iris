import { mergeConfig } from "vitest/config";
import base from "../vitest.config.ts";
import { mutants } from "./mutants.mjs";
import { workspace } from "./packages.mjs";

const { IRIS_MUTANT: number } = process.env;
const mutant = mutants[number];

// The mistake exists only in what Vitest loads, so no file changes and many runs can go on at once.
export default mergeConfig(base, {
  root: workspace,
  // The cache does not know about the mistake, and would give out the right code.
  test: { fsModuleCache: false },
  plugins: [
    {
      name: "iris-mutant",
      enforce: "pre",
      transform(code, id) {
        if (mutant === undefined || id !== `${workspace}${mutant.file}`) {
          return null;
        }

        return {
          code: code.replace(mutant.find, () => mutant.replace),
          map: null,
        };
      },
    },
  ],
});
