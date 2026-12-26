import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import ts from "typescript";
import { packages, workspace } from "./packages.mjs";

const artifacts = path.join(workspace, ".artifacts");
const consumer = mkdtempSync(path.join(tmpdir(), "iris-consumer-"));

const run = (command, args, cwd = consumer, env = {}) => {
  try {
    return execFileSync(command, args, {
      cwd,
      encoding: "utf8",
      stdio: "pipe",
      env: { ...process.env, ...env },
    });
  } catch (error) {
    throw new Error(
      `${command} ${args.join(" ")} failed:\n${error.stdout}\n${error.stderr}`,
      { cause: error },
    );
  }
};

/** Puts a package that passed next to its checksum, where publish.yml finds it. */
const stage = ({ name }, tarball) => {
  const directory = path.join(artifacts, "release", name);
  const file = path.basename(tarball);
  const hash = createHash("sha256").update(readFileSync(tarball)).digest("hex");

  mkdirSync(directory, { recursive: true });
  copyFileSync(tarball, path.join(directory, file));
  writeFileSync(path.join(directory, "SHA256SUMS"), `${hash}  ${file}\n`);
};

const listEntries = ({ exports }) =>
  Object.values(exports).flatMap(({ types, import: source }) => [
    path.normalize(types),
    path.normalize(source),
  ]);

const FORBIDDEN = [ts.SyntaxKind.AnyKeyword, ts.SyntaxKind.ReadonlyKeyword];

const verifyDeclaration = (file) => {
  const source = ts.createSourceFile(
    file,
    readFileSync(file, "utf8"),
    ts.ScriptTarget.Latest,
  );

  const visit = (node) => {
    // `-readonly` takes one away.
    if (ts.isMappedTypeNode(node)) {
      assert(
        node.readonlyToken === undefined ||
          node.readonlyToken.kind === ts.SyntaxKind.MinusToken,
        `${file} adds readonly`,
      );
    }

    assert(
      !FORBIDDEN.includes(node.kind),
      `${file} exposes ${ts.SyntaxKind[node.kind]}`,
    );
    ts.forEachChild(node, visit);
  };

  visit(source);
};

try {
  mkdirSync(artifacts, { recursive: true });
  rmSync(path.join(artifacts, "release"), { recursive: true, force: true });

  const tarballs = packages.map(({ directory, manifest }) => {
    const root = path.join(workspace, directory);

    run("pnpm", ["exec", "publint", "--strict", directory], workspace);

    const [packed] = JSON.parse(
      run(
        "npm",
        ["pack", "--ignore-scripts", "--json", "--pack-destination", artifacts],
        root,
      ),
    );

    const files = packed.files.map((file) => file.path);

    for (const required of ["README.md", "LICENSE", ...listEntries(manifest)]) {
      assert(files.includes(required), `${manifest.name} ships no ${required}`);
    }

    assert.deepEqual(
      files.filter((file) =>
        /^src\/|\.(?:test|fixture|contracts)\.|\/contracts\//.test(file),
      ),
      [],
      `${manifest.name} ships files that nobody needs`,
    );

    for (const field of ["dependencies", "optionalDependencies"]) {
      assert.equal(manifest[field], undefined, `${manifest.name} has ${field}`);
    }

    assert(
      manifest.scripts?.["lint:typescript"] !== undefined,
      `${manifest.name} has no lint:typescript, so nobody checks its types`,
    );

    for (const file of readdirSync(path.join(root, "dist"), {
      recursive: true,
    })) {
      const source = path.join(root, "dist", file);

      if (!/\.(?:js|d\.ts)$/.test(file)) {
        continue;
      }

      assert(
        !/from\s+["']src\//.test(readFileSync(source, "utf8")),
        `${file} kept the src alias`,
      );

      if (file.endsWith(".d.ts")) {
        verifyDeclaration(source);
      }
    }

    return path.join(artifacts, packed.filename);
  });

  writeFileSync(
    path.join(consumer, "package.json"),
    JSON.stringify({ name: "consumer", private: true, type: "module" }),
  );
  run("npm", [
    "install",
    "--offline",
    "--legacy-peer-deps",
    "--no-audit",
    "--no-fund",
    ...tarballs,
  ]);

  // The peers an app has, at the versions this repository tests.
  mkdirSync(path.join(consumer, "node_modules/@types"), { recursive: true });

  for (const peer of [
    "react",
    "react-dom",
    "react-native",
    "@types/react",
    "vitest",
  ]) {
    symlinkSync(
      path.join(workspace, "node_modules", peer),
      path.join(consumer, "node_modules", peer),
    );
  }

  writeFileSync(
    path.join(consumer, "app.tsx"),
    `import { Iris, permission } from "@priemskiyyy/iris";
import { browser } from "@priemskiyyy/iris-browser";
import { createSimulator, explain } from "@priemskiyyy/iris-devtools";
import { IrisGallery } from "@priemskiyyy/iris-devtools/react";
import { expo } from "@priemskiyyy/iris-expo";
import { native } from "@priemskiyyy/iris-react-native-permissions";
import { IrisProvider, useIris, usePermission } from "@priemskiyyy/iris-react";
import type { RegisteredKind } from "@priemskiyyy/iris-react";
import { createMockAdapter } from "@priemskiyyy/iris/mock";
import type { AdapterFixture } from "@priemskiyyy/iris/testing";

const permissions = {
  camera: permission({ reason: "Scan tickets at the door" }),
};

const simulator = createSimulator(browser());
const iris = new Iris({ permissions, adapter: simulator.adapter });

simulator.set("camera", "blocked");
explain(iris, "camera");

declare module "@priemskiyyy/iris-react" {
  interface Register {
    iris: typeof iris;
  }
}

export const Screen = () => {
  const camera = usePermission("camera");

  return <p>{camera.status}</p>;
};

// Without a registered Iris every string is a kind, and this is false.
export const isRegistered: string extends RegisteredKind ? false : true = true;
export const App = () => <IrisProvider iris={iris}><Screen /></IrisProvider>;

// The build must not write down the kinds of an app that registered nothing. Then every string is one, and this is false.
type Provided = ReturnType<typeof useIris>;
type Asked = Parameters<Provided["permission" | "group"]>[number];
export const isKnown: string extends Asked ? false : true = true;

export const Gallery = () => (
  <IrisGallery kind="camera" permissions={permissions}>{() => <Screen />}</IrisGallery>
);
export const adapters = [expo, native, createMockAdapter];
export const isLate = ({ listeners }: AdapterFixture) => listeners() > 0;
`,
  );

  // An app with Expo, whose config the compiler reads here and Expo reads below.
  const app = path.join(consumer, "app");

  mkdirSync(path.join(app, "src"), { recursive: true });

  for (const name of ["expo", "expo-camera"]) {
    symlinkSync(
      path.join(workspace, "node_modules", name),
      path.join(consumer, "node_modules", name),
    );
  }

  writeFileSync(
    path.join(app, "package.json"),
    JSON.stringify({ name: "tickets", version: "1.0.0" }),
  );
  writeFileSync(
    path.join(app, "src/permissions.ts"),
    `import { permission } from "@priemskiyyy/iris";

export const permissions = {
  camera: permission({ reason: "Scan tickets at the door" }),
  microphone: permission({ reason: "Record a message" }),
};
`,
  );
  // The options of a plugin of Expo overwrite a line, or delete it.
  writeFileSync(
    path.join(app, "app.config.ts"),
    `import { withIris } from "@priemskiyyy/iris-expo/plugin";
import { permissions } from "./src/permissions.ts";

export default withIris(
  {
    name: "Tickets",
    slug: "tickets",
    ios: { bundleIdentifier: "com.example.tickets" },
    android: { package: "com.example.tickets" },
    plugins: [
      ["expo-camera", { cameraPermission: "Camera please", microphonePermission: false }],
    ],
  },
  { permissions },
);
`,
  );

  writeFileSync(
    path.join(consumer, "tsconfig.json"),
    JSON.stringify({
      compilerOptions: {
        strict: true,
        exactOptionalPropertyTypes: true,
        skipLibCheck: false,
        noEmit: true,
        allowImportingTsExtensions: true,
        jsx: "react-jsx",
        target: "es2022",
        module: "nodenext",
        lib: ["es2022", "dom"],
        types: [],
      },
    }),
  );

  for (const compiler of [
    "node_modules/.bin/tsc",
    "tools/typescript-7/node_modules/.bin/tsc",
  ]) {
    run(path.join(workspace, compiler), ["-p", "."]);
  }

  const listValues = (file) => {
    const program = ts.createProgram({ rootNames: [file], options: {} });
    const checker = program.getTypeChecker();
    const module = checker.getSymbolAtLocation(program.getSourceFile(file));

    return checker.getExportsOfModule(module).flatMap((symbol) => {
      const target =
        symbol.flags & ts.SymbolFlags.Alias
          ? checker.getAliasedSymbol(symbol)
          : symbol;

      return target.flags & ts.SymbolFlags.Value ? [symbol.name] : [];
    });
  };

  const promised = packages.flatMap(({ directory, manifest }) =>
    Object.entries(manifest.exports)
      // One runs only in Vitest, and one only where React Native is. Metro bundles that one.
      .filter(([entry]) => !["./testing", "./react-native"].includes(entry))
      .map(([entry, { types }]) => [
        path.posix.join(manifest.name, entry),
        listValues(path.join(workspace, directory, types)),
      ]),
  );

  writeFileSync(
    path.join(consumer, "run.mjs"),
    `import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { Iris, permission } from "@priemskiyyy/iris";
import { browser } from "@priemskiyyy/iris-browser";
import { IrisProvider, usePermission } from "@priemskiyyy/iris-react";
import { createMockAdapter } from "@priemskiyyy/iris/mock";

for (const [entry, promised] of ${JSON.stringify(promised)}) {
  const values = await import(entry);

  assert.deepEqual(promised.filter((name) => values[name] === undefined), [], entry + " has a type without a value");
}

const permissions = { camera: permission({ reason: "Scan tickets" }) };

// The example of the README.
const { adapter, prompts, settings } = createMockAdapter({
  platform: "android",
  permissions: { camera: "askable" },
});

const iris = new Iris({ permissions, adapter });
const answer = iris.permission("camera").ensure();

await prompts.answer("allow");
assert.deepEqual(await answer, { status: "granted" });
await settings.change({ camera: "blocked" });

// A server renders a page with the adapter for the browser, and knows nothing.
const Screen = () => createElement("p", null, usePermission("camera").status);
const onServer = new Iris({ permissions, adapter: browser() });

await onServer.start();
assert.equal(
  renderToString(createElement(IrisProvider, { iris: onServer }, createElement(Screen))),
  "<p>unknown</p>",
);
`,
  );
  run("node", ["run.mjs"]);

  // What Expo itself makes of the config plugin, and what the check says about it.
  const { _internal: made } = JSON.parse(
    run(
      "node",
      [
        path.join(workspace, "node_modules/expo/bin/cli"),
        "config",
        "--type",
        "introspect",
        "--json",
      ],
      app,
      { EXPO_OFFLINE: "1", EXPO_NO_TELEMETRY: "1", CI: "1" },
    ),
  );

  const { infoPlist } = made.modResults.ios;

  const named = made.modResults.android.manifest.manifest[
    "uses-permission"
  ].map(({ $ }) => $["android:name"]);

  assert.equal(infoPlist.NSCameraUsageDescription, "Scan tickets at the door");
  assert.equal(infoPlist.NSMicrophoneUsageDescription, "Record a message");
  assert(named.includes("android.permission.CAMERA"));
  assert(named.includes("android.permission.RECORD_AUDIO"));

  writeFileSync(
    path.join(app, "Info.plist"),
    `<plist version="1.0"><dict><key>NSCameraUsageDescription</key><string>${infoPlist.NSCameraUsageDescription}</string><key>NSMicrophoneUsageDescription</key><string>${infoPlist.NSMicrophoneUsageDescription}</string></dict></plist>`,
  );
  writeFileSync(
    path.join(app, "check.mjs"),
    `import assert from "node:assert/strict";
import { checkNativeConfig } from "@priemskiyyy/iris-check";
import { permissions } from "./src/permissions.ts";

assert.deepEqual(await checkNativeConfig(permissions, { infoPlist: "Info.plist" }), []);
`,
  );
  run("node", ["check.mjs"], app);

  // The suite for adapters runs only in a Vitest, which is where people use it.
  writeFileSync(
    path.join(consumer, "adapter.test.mjs"),
    `import { createMockAdapter } from "@priemskiyyy/iris/mock";
import { testPermissionAdapter } from "@priemskiyyy/iris/testing";

testPermissionAdapter("a phone where everything was allowed", () => {
  const { adapter, app, prompts } = createMockAdapter({ permissions: { camera: "granted" } });
  let listeners = 0;

  return {
    adapter: {
      ...adapter,
      watch: (look) => {
        const stop = adapter.watch(look);

        listeners = 1;

        return () => {
          stop();
          listeners = 0;
        };
      },
    },
    prompts: () => prompts.shown.length,
    listeners: () => listeners,
    comeBack: () => {
      app.resume();
    },
  };
});
`,
  );
  run("node", ["node_modules/vitest/vitest.mjs", "run"]);

  for (const [index, { manifest }] of packages.entries()) {
    stage(manifest, tarballs[index]);
  }

  console.log(
    `${packages.length} packages: packed, installed, type-checked on TypeScript 6 and 7, and used on Node ${process.version}: a prompt, a page from a server, a config that Expo read and a suite for an adapter.`,
  );
} finally {
  rmSync(consumer, { recursive: true, force: true });
}
