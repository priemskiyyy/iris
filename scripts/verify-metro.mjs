import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { readFileSync, rmSync } from "node:fs";
import path from "node:path";
import { promisify } from "node:util";
import { packages, workspace } from "./packages.mjs";

// Bundles an app with Metro, as an app of yours is, and lets Hermes compile it. Nothing runs: this says that every file is found and that the engine of a phone can read it.

const app = path.join(workspace, "examples/expo");
const output = path.join(workspace, ".artifacts/metro");

rmSync(output, { recursive: true, force: true });

const bundle = async (platform) => {
  const directory = path.join(output, platform);

  await promisify(execFile)(
    process.execPath,
    [
      path.join(app, "node_modules/expo/bin/cli"),
      "export",
      "--platform",
      platform,
      "--output-dir",
      directory,
      "--source-maps",
    ],
    {
      cwd: app,
      env: {
        ...process.env,
        CI: "1",
        EXPO_NO_TELEMETRY: "1",
        EXPO_OFFLINE: "1",
      },
    },
  );

  const { fileMetadata } = JSON.parse(
    readFileSync(path.join(directory, "metadata.json"), "utf8"),
  );

  const file = path.join(directory, fileMetadata[platform].bundle);

  assert(file.endsWith(".hbc"), `Hermes did not compile ${file}`);

  const { sources } = JSON.parse(readFileSync(`${file}.map`, "utf8"));

  return sources;
};

const bundles = await Promise.all(["ios", "android"].map(bundle));

// What a phone gets. The others are for a browser and for a test.
const onPhone = packages.filter(
  ({ directory }) => !/\/(?:browser|check)$/.test(directory),
);

for (const { directory, manifest } of onPhone) {
  for (const sources of bundles) {
    assert(
      sources.some((source) => source.includes(`${directory}/dist/`)),
      `${manifest.name} is not in the bundle`,
    );
  }
}

console.log(
  `${onPhone.length} packages bundled with Metro and compiled with Hermes, for iOS and for Android.`,
);
