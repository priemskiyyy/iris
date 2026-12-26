import { permission } from "@priemskiyyy/iris";
import type { ExpoConfig } from "expo/config";
import type { ExportedConfig, Mod } from "expo/config-plugins";
import {
  AndroidConfig,
  compileModsAsync,
  withAndroidManifest,
} from "expo/config-plugins";
import type { ManifestMod } from "src/types/internal/ManifestMod";
import { withIris } from "src/utils/withIris";
import { describe, expect, test } from "vitest";

const permissions = {
  camera: permission({ reason: "Scan tickets at the door" }),
  photos: permission({ reason: "Show your gallery" }),
};

const mod: unknown = expect.any(Function);
const mods = { ios: { infoPlist: mod }, android: { manifest: mod } };

test("the reason on the screen is the reason in the prompt", () => {
  const config = withIris(
    { name: "Tickets", slug: "tickets" },
    { permissions },
  );

  expect(config).toEqual({
    mods,
    name: "Tickets",
    slug: "tickets",
    ios: {
      infoPlist: {
        NSCameraUsageDescription: "Scan tickets at the door",
        NSPhotoLibraryUsageDescription: "Show your gallery",
      },
    },
    android: {
      permissions: [
        "android.permission.CAMERA",
        "android.permission.READ_MEDIA_IMAGES",
        "android.permission.READ_MEDIA_VISUAL_USER_SELECTED",
      ],
    },
  });
});

test("whatever else the app says about itself stays", () => {
  const config = withIris(
    {
      name: "Tickets",
      ios: {
        bundleIdentifier: "com.example.tickets",
        infoPlist: { ITSAppUsesNonExemptEncryption: false },
      },
      android: {
        package: "com.example.tickets",
        permissions: [
          "android.permission.VIBRATE",
          "android.permission.CAMERA",
        ],
      },
    },
    { permissions: { camera: permissions.camera } },
  );

  expect(config).toEqual({
    mods,
    name: "Tickets",
    ios: {
      bundleIdentifier: "com.example.tickets",
      infoPlist: {
        ITSAppUsesNonExemptEncryption: false,
        NSCameraUsageDescription: "Scan tickets at the door",
      },
    },
    android: {
      package: "com.example.tickets",
      permissions: ["android.permission.VIBRATE", "android.permission.CAMERA"],
    },
  });
});

test("an old text in the config does not hide the reason", () => {
  const config = withIris(
    { ios: { infoPlist: { NSCameraUsageDescription: "Camera please" } } },
    { permissions: { camera: permissions.camera } },
  );

  expect(config.ios.infoPlist).toEqual({
    NSCameraUsageDescription: "Scan tickets at the door",
  });
});

test("a plugin that deletes a line or writes another text comes too late", async () => {
  const config = withIris({ name: "Tickets" }, { permissions });

  // Expo runs this one last, over what every other plugin has made.
  const made = await config.mods.ios.infoPlist({
    modResults: {
      ITSAppUsesNonExemptEncryption: false,
      NSCameraUsageDescription: "Camera please",
    },
  });

  expect(made.modResults).toEqual({
    ITSAppUsesNonExemptEncryption: false,
    NSCameraUsageDescription: "Scan tickets at the door",
    NSPhotoLibraryUsageDescription: "Show your gallery",
  });
});

test("the mods of plugins that ran before stay, and run first", async () => {
  const dangerous = () => undefined;

  const config = withIris(
    {
      name: "Tickets",
      mods: {
        ios: {
          dangerous,
          infoPlist: async (config: { modResults: object }) => ({
            ...config,
            modResults: {
              CFBundleDisplayName: "Tickets",
              NSCameraUsageDescription: "Camera please",
            },
          }),
        },
        android: { dangerous },
      },
    },
    { permissions: { camera: permissions.camera } },
  );

  expect(config.mods).toMatchObject({
    ios: { dangerous },
    android: { dangerous },
  });

  const made = await config.mods.ios.infoPlist({ modResults: {} });

  expect(made.modResults).toEqual({
    CFBundleDisplayName: "Tickets",
    NSCameraUsageDescription: "Scan tickets at the door",
  });
});

describe("another plugin and a line of the Android manifest", () => {
  const {
    withBlockedPermissions,
    withInternalBlockedPermissions,
    withPermissions,
  } = AndroidConfig.Permissions;

  const CAMERA = "android.permission.CAMERA";
  const LOCATION = "android.permission.ACCESS_FINE_LOCATION";

  type Lines = { $: { [attribute: string]: string | undefined } }[];

  /** Lets Expo run its own plugins and this one, and says what the manifest has about one name. */
  const prebuild = async (
    name: string,
    makeConfig: (config: ExpoConfig) => ExpoConfig,
  ) => {
    const found: Lines[number]["$"][] = [];

    const { mods, ...config }: ExportedConfig = withPermissions(
      makeConfig({ name: "Tickets", slug: "tickets" }),
    );

    // The one that starts all others also has what the last of them returns.
    const manifest: Mod<AndroidConfig.Manifest.AndroidManifest> = async (
      mod,
    ) => {
      const made = (await mods?.android?.manifest?.(mod)) ?? mod;
      const lines: Lines = made.modResults.manifest["uses-permission"] ?? [];

      for (const { $: attributes } of lines) {
        if (attributes["android:name"] === name) {
          found.push(attributes);
        }
      }

      return made;
    };

    await compileModsAsync(
      { ...config, mods: { ...mods, android: { ...mods?.android, manifest } } },
      { projectRoot: "/tickets", introspect: true, platforms: ["android"] },
    );

    return found;
  };

  /** What a plugin does that writes the lines by itself. */
  const write = (config: ExpoConfig, lines: Lines) =>
    withAndroidManifest(config, (made) => {
      Object.assign(made.modResults.manifest, { "uses-permission": lines });

      return made;
    });

  test("an option of expo-image-picker does not take away a declared camera", async () => {
    const lines = await prebuild(CAMERA, (config) =>
      withBlockedPermissions(withIris(config, { permissions }), [CAMERA]),
    );

    expect(lines).toEqual([{ "android:name": CAMERA }]);
  });

  test("it does not matter which plugin comes first", async () => {
    const lines = await prebuild(CAMERA, (config) =>
      withIris(withBlockedPermissions(config, [CAMERA]), { permissions }),
    );

    expect(lines).toEqual([{ "android:name": CAMERA }]);
  });

  test("a limit to older phones does not count for a declared location", async () => {
    const lines = await prebuild(LOCATION, (config) =>
      write(
        withIris(config, {
          permissions: { location: permission({ reason: "Find the door" }) },
        }),
        [
          {
            $: {
              "android:name": LOCATION,
              "android:maxSdkVersion": "30",
              "tools:replace": "android:maxSdkVersion",
            },
          },
        ],
      ),
    );

    expect(lines).toEqual([{ "android:name": LOCATION }]);
  });

  test("what else a line says stays", async () => {
    const line = {
      "android:name": "android.permission.BLUETOOTH_SCAN",
      "android:usesPermissionFlags": "neverForLocation",
      "tools:targetApi": "s",
    };

    const lines = await prebuild(line["android:name"], (config) =>
      write(
        withIris(config, {
          permissions: { bluetooth: permission({ reason: "Find the door" }) },
        }),
        [{ $: line }],
      ),
    );

    expect(lines).toEqual([line]);
  });

  test("what the app does not declare stays blocked and limited", async () => {
    const block = (config: ExpoConfig) =>
      withBlockedPermissions(withIris(config, { permissions }), [LOCATION]);

    expect(await prebuild(LOCATION, block)).toEqual([
      { "android:name": LOCATION, "tools:node": "remove" },
    ]);
    expect(
      await prebuild("android.permission.READ_EXTERNAL_STORAGE", block),
    ).toEqual([
      {
        "android:name": "android.permission.READ_EXTERNAL_STORAGE",
        "android:maxSdkVersion": "32",
        "tools:replace": "android:maxSdkVersion",
      },
    ]);
  });

  test.each([CAMERA, "CAMERA"])(
    "what the app itself blocks as %s stays blocked",
    async (name) => {
      const lines = await prebuild(CAMERA, (config) =>
        withInternalBlockedPermissions(
          withIris(
            { ...config, android: { blockedPermissions: [name] } },
            { permissions },
          ),
        ),
      );

      expect(lines).toEqual([
        { "android:name": CAMERA, "tools:node": "remove" },
      ]);
    },
  );
});

test("the rest of the manifest stays, also what a plugin before wrote", async () => {
  const config = withIris(
    {
      name: "Tickets",
      mods: {
        android: {
          manifest: async (made: ManifestMod) => ({
            ...made,
            modResults: {
              manifest: {
                ...made.modResults.manifest,
                queries: [{ package: "com.example.maps" }],
              },
            },
          }),
        },
      },
    },
    { permissions: { camera: permissions.camera } },
  );

  const made = await config.mods.android.manifest({
    modResults: { manifest: { "uses-permission": [] } },
  });

  expect(made.modResults).toEqual({
    manifest: {
      queries: [{ package: "com.example.maps" }],
      "uses-permission": [
        { $: { "android:name": "android.permission.CAMERA" } },
      ],
    },
  });
});

test("the config that goes in is not changed", () => {
  const config = { ios: { infoPlist: {} }, android: { permissions: [] } };

  withIris(config, { permissions });

  expect(config).toEqual({
    ios: { infoPlist: {} },
    android: { permissions: [] },
  });
});
