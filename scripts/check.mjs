import { spawn } from "node:child_process";
import { performance } from "node:perf_hooks";
import { workspace } from "./packages.mjs";

// The packages read each other's build, so it comes first. The lint probes write files that ESLint would find, so they come after it.
const STEPS = [
  ["build"],
  [
    "lint:prettier",
    "lint:typescript",
    "lint:words",
    "lint:skills",
    "verify:release",
    "test:unit",
  ],
  ["lint:eslint", "test:contracts", "test:any"],
  ["test:lint", "verify:snippets", "build:docs", "test:native"],
  ["test:package", "test:metro", "verify:docs"],
];

const run = (name) =>
  new Promise((resolve) => {
    const start = performance.now();
    const output = [];
    const child = spawn("pnpm", ["--silent", "run", name], { cwd: workspace });

    child.stdout.on("data", (chunk) => output.push(chunk));
    child.stderr.on("data", (chunk) => output.push(chunk));
    child.on("close", (code) => {
      const seconds = ((performance.now() - start) / 1000).toFixed(1);
      const lines = Buffer.concat(output).toString().trimEnd().split("\n");

      if (code === 0) {
        console.log(`ok     ${name} (${seconds}s) ${lines.at(-1)}`);
      } else {
        console.log(`FAILED ${name} (${seconds}s)\n${lines.join("\n")}`);
      }

      resolve(code === 0);
    });
  });

const answers = [];

for (const names of STEPS) {
  answers.push(...(await Promise.all(names.map(run))));
}

if (answers.includes(false)) {
  process.exit(1);
}

console.log(`\nAll ${answers.length} checks passed.`);
