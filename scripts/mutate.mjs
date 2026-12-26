import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import path from "node:path";
import { mutants } from "./mutants.mjs";
import { workspace } from "./packages.mjs";

// `pnpm test:mutants "a listener"` runs only the ones that say so, or that are in a file with that name.

// Long enough for all tests on a slow machine. A mistake that hangs is a mistake that was noticed.
const PATIENCE = 30_000;

for (const { file, find, describes } of mutants) {
  const places = readFileSync(path.join(workspace, file), "utf8").split(find);

  if (places.length !== 2) {
    console.error(
      `"${describes}" fits ${places.length - 1} places in ${file}. It has to fit one:\n${find}`,
    );
    process.exit(1);
  }
}

const [, , wanted = ""] = process.argv;

const hanging = new Set();

const run = (number, options) =>
  new Promise((resolve) => {
    const child = spawn(
      "pnpm",
      [
        "exec",
        "vitest",
        "run",
        "--config",
        "scripts/mutate.config.mjs",
        "--bail",
        "1",
        "--maxWorkers",
        "1",
        ...options,
      ],
      {
        cwd: workspace,
        env: { ...process.env, IRIS_MUTANT: String(number) },
        stdio: "ignore",
        detached: true,
      },
    );

    const timer = setTimeout(() => {
      hanging.add(number);
      process.kill(-child.pid, "SIGKILL");
    }, PATIENCE);

    child.on("close", (code) => {
      clearTimeout(timer);
      resolve(code === 0);
    });
  });

// The laws go through thousands of orders, so they run only for what the other tests do not notice.
const passes = async (number, directory) =>
  (await run(number, [directory, "--exclude", "**/laws/**"])) &&
  run(number, [`${directory}/src/laws`, "--passWithNoTests"]);

if (!(await passes("none", "packages"))) {
  console.error("The tests fail before anything is changed.");
  process.exit(1);
}

if (await passes(0, "packages")) {
  console.error("The first mistake breaks everything, and was not planted.");
  process.exit(1);
}

const missed = [];

const waiting = [...mutants.entries()]
  .slice(1)
  .filter(([, { file, describes }]) =>
    `${file}: ${describes}`.includes(wanted),
  );

const count = waiting.length;

const work = async () => {
  for (let next = waiting.shift(); next; next = waiting.shift()) {
    const [number, { file, describes }] = next;

    const [directory] = file.split("/src/");

    if (await passes(number, directory)) {
      missed.push(`${file}: ${describes}`);
      console.log(`MISSED ${file}: ${describes}`);
    }
  }
};

await Promise.all(Array.from({ length: availableParallelism() }, work));

if (missed.length > 0) {
  console.error(`${missed.length} of ${count} mistakes were missed.`);
  process.exit(1);
}

console.log(
  `All ${count} mistakes were noticed, ${hanging.size} of them because the tests hang.`,
);
