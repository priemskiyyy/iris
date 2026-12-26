import { mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { permission } from "@priemskiyyy/iris";
import { checkNativeConfig } from "src/checkNativeConfig";
import { podNames } from "src/utils/constants/podNames";
import { describe, expect, onTestFinished, test } from "vitest";

const camera = permission({ reason: "Scan tickets at the door" });
const calendar = permission({ reason: "Add the talk & the break" });
const photos = permission({ reason: "Show your gallery" });
const bluetooth = permission({ reason: "Find the lock" });
const location = permission({ reason: "Show the way" });
const backgroundLocation = permission({ reason: "Record the whole walk" });

const write = async (name: string, text: string) => {
  const directory = await mkdtemp(path.join(tmpdir(), "iris-check-"));
  const file = path.join(directory, name);

  onTestFinished(() => rm(directory, { recursive: true }));
  await writeFile(file, text);

  return file;
};

const writePlist = (...lines: string[]) =>
  write(
    "Info.plist",
    `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>CFBundleName</key>
  <string>$(PRODUCT_NAME)</string>
${lines.join("\n")}
</dict>
</plist>
`,
  );

const writeManifest = (...lines: string[]) =>
  write(
    "AndroidManifest.xml",
    `<manifest xmlns:android="http://schemas.android.com/apk/res/android" xmlns:tools="http://schemas.android.com/tools">
${lines.join("\n")}
  <application android:name=".MainApplication" />
</manifest>
`,
  );

const name = (permissionName: string, rest = "") =>
  `  <uses-permission android:name="android.permission.${permissionName}"${rest} />`;

describe("Info.plist", () => {
  test("has every reason, and then there is nothing to say", async () => {
    const infoPlist = await writePlist(
      "  <key>NSCameraUsageDescription</key>",
      "  <string>Scan tickets at the door</string>",
      "  <key>NSCalendarsFullAccessUsageDescription</key>",
      "  <string>Add the talk &amp; the break</string>",
      "  <key> NSCalendarsUsageDescription </key>",
      "  <string>Add the talk &#38; the &#x62;reak</string>",
    );

    expect(
      await checkNativeConfig({ camera, calendar }, { infoPlist }),
    ).toEqual([]);
  });

  test("without a reason ends the app at the first prompt", async () => {
    const infoPlist = await writePlist();

    expect(await checkNativeConfig({ camera }, { infoPlist })).toEqual([
      {
        kind: "camera",
        file: infoPlist,
        missing: "NSCameraUsageDescription",
        because: "iOS ends the app at the first prompt without it.",
      },
    ]);
  });

  test("of two names for the calendar, one is for older phones", async () => {
    const infoPlist = await writePlist();
    const problems = await checkNativeConfig({ calendar }, { infoPlist });

    expect(problems.map(({ missing, because }) => [missing, because])).toEqual([
      [
        "NSCalendarsFullAccessUsageDescription",
        "iOS ends the app at the first prompt without it.",
      ],
      [
        "NSCalendarsUsageDescription",
        "Before iOS 17, iOS ends the app at the first prompt without it.",
      ],
    ]);
  });

  test("a line in a comment is not there", async () => {
    const infoPlist = await writePlist(
      "  <!-- <key>NSCameraUsageDescription</key>",
      "  <string>Scan tickets at the door</string> -->",
    );

    expect(await checkNativeConfig({ camera }, { infoPlist })).toHaveLength(1);
  });

  test.each([
    ["<string>Camera please</string>", "Camera please"],
    ["<string></string>", ""],
    ["<string/>", ""],
  ])("%s is not the reason that the app declares", async (line, text) => {
    const infoPlist = await writePlist(
      "  <key>NSCameraUsageDescription</key>",
      `  ${line}`,
    );

    expect(await checkNativeConfig({ camera }, { infoPlist })).toEqual([
      {
        kind: "camera",
        file: infoPlist,
        missing: 'NSCameraUsageDescription "Scan tickets at the door"',
        because: `The prompt says "${text}", and the app declares another reason.`,
      },
    ]);
  });

  test("a line deeper in the file is not the line that iOS reads", async () => {
    const infoPlist = await writePlist(
      "  <key>NSExtension</key>",
      "  <dict>",
      "    <key>NSCameraUsageDescription</key>",
      "    <string>Scan tickets at the door</string>",
      "  </dict>",
    );

    expect(await checkNativeConfig({ camera }, { infoPlist })).toMatchObject([
      { missing: "NSCameraUsageDescription" },
    ]);
  });

  test("a reason may be written as it is, without codes", async () => {
    const infoPlist = await writePlist(
      "  <key>NSCalendarsFullAccessUsageDescription</key>",
      "  <string><![CDATA[Add the talk & the break]]></string>",
      "  <key>NSCalendarsUsageDescription</key>",
      "  <string>Add the talk <!-- both --><![CDATA[& the break]]></string>",
    );

    expect(await checkNativeConfig({ calendar }, { infoPlist })).toEqual([]);
  });

  test("that was cut off or mixed up is not read by halves", async () => {
    const cut = await write(
      "Info.plist",
      '<plist version="1.0"><dict><key>NSCameraUsageDescription</key>',
    );

    const mixed = await write(
      "Info.plist",
      "<plist><dict><key>A</dict></key></plist>",
    );

    await expect(
      checkNativeConfig({ camera }, { infoPlist: cut }),
    ).rejects.toThrow(`${cut} cannot be read: <dict> is never closed.`);

    await expect(
      checkNativeConfig({ camera }, { infoPlist: mixed }),
    ).rejects.toThrow(`${mixed} cannot be read: </dict> closes <key>.`);
  });

  test("that is not text cannot be read, and says what to do", async () => {
    const infoPlist = await write("Info.plist", "bplist00\u0000\u0001");

    await expect(checkNativeConfig({ camera }, { infoPlist })).rejects.toThrow(
      `${infoPlist} is not an XML property list. Convert it with: plutil -convert xml1`,
    );
  });
});

describe("the Android manifest", () => {
  test("names everything, and then there is nothing to say", async () => {
    const manifest = await writeManifest(
      name("CAMERA"),
      `  <uses-permission
    android:maxSdkVersion='30'
    android:name='android.permission.ACCESS_FINE_LOCATION' />`,
      name("BLUETOOTH_SCAN", ' android:usesPermissionFlags="neverForLocation"'),
      name("BLUETOOTH_CONNECT"),
    );

    expect(
      await checkNativeConfig({ camera, bluetooth }, { manifest }),
    ).toEqual([]);
  });

  test("without a name refuses without a prompt", async () => {
    const manifest = await writeManifest("  <!-- " + name("CAMERA") + " -->");

    expect(await checkNativeConfig({ camera }, { manifest })).toEqual([
      {
        kind: "camera",
        file: manifest,
        missing: "android.permission.CAMERA",
        because: "Android refuses what the manifest does not name.",
      },
    ]);
  });

  test("a name inside of the application is not read by Android", async () => {
    const manifest = await write(
      "AndroidManifest.xml",
      `<manifest><application>${name("CAMERA")}</application></manifest>`,
    );

    expect(await checkNativeConfig({ camera }, { manifest })).toMatchObject([
      { missing: "android.permission.CAMERA" },
    ]);
  });

  test("a line that declares a permission does not ask for it", async () => {
    const manifest = await writeManifest(
      '  <permission android:name="android.permission.CAMERA" />',
    );

    expect(await checkNativeConfig({ camera }, { manifest })).toMatchObject([
      { missing: "android.permission.CAMERA" },
    ]);
  });

  test("a bracket in an attribute does not end the line", async () => {
    const manifest = await writeManifest(
      `  <uses-permission tools:ignore="a > b" android:name="android.permission.CAMERA" />`,
    );

    expect(await checkNativeConfig({ camera }, { manifest })).toEqual([]);
  });

  test("that is another file says so", async () => {
    const manifest = await write("AndroidManifest.xml", "<resources />");

    await expect(checkNativeConfig({ camera }, { manifest })).rejects.toThrow(
      `${manifest} is not an Android manifest.`,
    );
  });

  test("a line that another one takes out is not there", async () => {
    const manifest = await writeManifest(
      name("CAMERA", ' tools:node="remove"'),
    );

    expect(await checkNativeConfig({ camera }, { manifest })).toHaveLength(1);
  });

  test("an older Android has another name for the same", async () => {
    const manifest = await writeManifest(
      name("BLUETOOTH_SCAN"),
      name("BLUETOOTH_CONNECT"),
    );

    expect(await checkNativeConfig({ bluetooth }, { manifest })).toEqual([
      {
        kind: "bluetooth",
        file: manifest,
        missing: "android.permission.ACCESS_FINE_LOCATION",
        because: "Android asks for this one up to version 30 of its SDK.",
      },
    ]);

    expect(
      await checkNativeConfig({ bluetooth }, { manifest, oldestAndroid: 31 }),
    ).toEqual([]);
  });

  test("a line for old phones is not enough for a new one", async () => {
    const manifest = await writeManifest(
      name("ACCESS_FINE_LOCATION", ' android:maxSdkVersion="30"'),
      name("ACCESS_COARSE_LOCATION"),
    );

    expect(await checkNativeConfig({ location }, { manifest })).toMatchObject([
      { missing: "android.permission.ACCESS_FINE_LOCATION" },
    ]);
  });

  test.each([
    [
      ["ACCESS_FINE_LOCATION", ""],
      ["ACCESS_FINE_LOCATION", "30"],
    ],
    [
      ["ACCESS_FINE_LOCATION", "30"],
      ["ACCESS_FINE_LOCATION", ""],
    ],
  ])(
    "of two lines for the same name the wider one counts",
    async (...lines) => {
      const manifest = await writeManifest(
        name("ACCESS_COARSE_LOCATION"),
        ...lines.map(([permissionName = "", last]) =>
          name(
            permissionName,
            last === "" ? "" : ` android:maxSdkVersion="${last}"`,
          ),
        ),
      );

      expect(await checkNativeConfig({ location }, { manifest })).toEqual([]);
    },
  );

  test("a line for old phones has to reach the last one of them", async () => {
    const manifest = await writeManifest(
      name("BLUETOOTH_SCAN"),
      name("BLUETOOTH_CONNECT"),
      name("ACCESS_FINE_LOCATION", ' android:maxSdkVersion="29"'),
    );

    expect(await checkNativeConfig({ bluetooth }, { manifest })).toHaveLength(
      1,
    );
  });
});

describe("Google Play", () => {
  test("wants to hear why an app reads all photos", async () => {
    const manifest = await writeManifest(
      name("READ_MEDIA_IMAGES"),
      name("READ_MEDIA_VISUAL_USER_SELECTED"),
      name("READ_EXTERNAL_STORAGE", ' android:maxSdkVersion="32"'),
    );

    expect(await checkNativeConfig({ photos }, { manifest })).toEqual([
      {
        kind: "photos",
        file: "Google Play",
        missing: "a declaration in the Play Console",
        because:
          'Only an app that needs the whole library may read it. Everybody else takes the photo picker. Say declaredToGooglePlay: ["photos"] when it is done.',
      },
    ]);

    expect(
      await checkNativeConfig(
        { photos },
        { manifest, declaredToGooglePlay: ["photos"] },
      ),
    ).toEqual([]);
  });

  test("wants to hear why an app follows somebody in the background", async () => {
    const manifest = await writeManifest(
      name("ACCESS_COARSE_LOCATION"),
      name("ACCESS_FINE_LOCATION"),
      name("ACCESS_BACKGROUND_LOCATION"),
    );

    const permissions = { location, backgroundLocation };

    expect(await checkNativeConfig(permissions, { manifest })).toEqual([
      {
        kind: "backgroundLocation",
        file: "Google Play",
        missing: "a declaration in the Play Console",
        because:
          'Only an app whose main feature needs the location in the background may read it there, and Google can hold back a release until it agrees. Say declaredToGooglePlay: ["backgroundLocation"] when it is done.',
      },
    ]);

    expect(
      await checkNativeConfig(permissions, {
        manifest,
        declaredToGooglePlay: ["backgroundLocation"],
      }),
    ).toEqual([]);
  });

  test("asks about each of them by itself", async () => {
    const manifest = await writeManifest(
      name("ACCESS_COARSE_LOCATION"),
      name("ACCESS_FINE_LOCATION"),
      name("ACCESS_BACKGROUND_LOCATION"),
      name("READ_MEDIA_IMAGES"),
      name("READ_MEDIA_VISUAL_USER_SELECTED"),
      name("READ_EXTERNAL_STORAGE", ' android:maxSdkVersion="32"'),
    );

    const problems = await checkNativeConfig(
      { location, backgroundLocation, photos },
      { manifest, declaredToGooglePlay: ["photos"] },
    );

    expect(problems.map(({ kind }) => kind)).toEqual(["backgroundLocation"]);
  });
});

test("both files are read, and a kind of your own needs nothing that Iris knows", async () => {
  const infoPlist = await writePlist();
  const manifest = await writeManifest();
  const health = permission({ reason: "Count your steps" });

  const problems = await checkNativeConfig(
    { camera, health },
    { infoPlist, manifest },
  );

  expect(problems.map(({ kind, file }) => [kind, path.basename(file)])).toEqual(
    [
      ["camera", "Info.plist"],
      ["camera", "AndroidManifest.xml"],
    ],
  );
});

describe("Podfile", () => {
  const writePodfile = (...lines: string[]) =>
    write(
      "Podfile",
      `node_require('react-native-permissions/scripts/setup.rb')

platform :ios, min_ios_version_supported
prepare_react_native_project!
${lines.join("\n")}

target 'Tickets' do
end
`,
    );

  test("names every kind, and then there is nothing to say", async () => {
    const podfile = await writePodfile(
      "setup_permissions([",
      "  'Camera',",
      '  "LocationWhenInUse",',
      "  'LocationAccuracy', # the exact place",
      "])",
    );

    expect(await checkNativeConfig({ camera, location }, { podfile })).toEqual(
      [],
    );
  });

  test("with a name in a comment does not have it", async () => {
    const podfile = await writePodfile(
      "setup_permissions([",
      "  # 'Camera',",
      "  'Microphone',",
      "])",
    );

    expect(await checkNativeConfig({ camera }, { podfile })).toEqual([
      {
        kind: "camera",
        file: podfile,
        missing: "Camera",
        because:
          "react-native-permissions calls it unavailable on iOS without this name, and a released app does not say why.",
      },
    ]);
  });

  test("that calls it twice has only what the last call names", async () => {
    const podfile = await writePodfile(
      "setup_permissions(['Camera', 'Bluetooth'])",
      "setup_permissions(['Camera', 'Calendars'])",
    );

    const problems = await checkNativeConfig(
      { camera, bluetooth, calendar },
      { podfile },
    );

    expect(problems.map(({ missing }) => missing)).toEqual(["Bluetooth"]);
  });

  test.each([
    "setup_permissions(%w[Camera Microphone])",
    "setup_permissions %w[\n  Camera\n  Microphone\n]",
    "setup_permissions(%w(Camera Microphone))",
    "setup_permissions ['Camera', 'Microphone']",
  ])("may write its list as %j", async (call) => {
    const podfile = await writePodfile(call);

    const problems = await checkNativeConfig(
      { camera, bluetooth },
      { podfile },
    );

    expect(problems.map(({ missing }) => missing)).toEqual(["Bluetooth"]);
  });

  test("with a call in a block of comments does not have it", async () => {
    const podfile = await writePodfile(
      "=begin",
      "setup_permissions(['Camera'])",
      "=end",
      "setup_permissions(['Bluetooth'])",
      "=begin",
      "setup_permissions(['Camera'])",
      "=end",
    );

    const problems = await checkNativeConfig(
      { camera, bluetooth },
      { podfile },
    );

    expect(problems.map(({ missing }) => missing)).toEqual(["Camera"]);
  });

  test("that never calls the SDK lacks everything", async () => {
    const podfile = await writePodfile();
    const problems = await checkNativeConfig({ camera, calendar }, { podfile });

    expect(problems.map(({ missing }) => missing)).toEqual([
      "Camera",
      "Calendars",
    ]);
  });

  test("without the accuracy calls a rough location granted", async () => {
    const podfile = await writePodfile(
      "setup_permissions(['LocationWhenInUse'])",
    );

    expect(await checkNativeConfig({ location }, { podfile })).toEqual([
      {
        kind: "location",
        file: podfile,
        missing: "LocationAccuracy",
        because: "A rough location is called granted without this name.",
      },
    ]);
  });

  test("has a file of its own with Swift Package Manager", async () => {
    const podfile = await write(
      "react-native-permissions.json",
      '["Camera", "Microphone"]',
    );

    const problems = await checkNativeConfig(
      { camera, bluetooth },
      { podfile },
    );

    expect(problems.map(({ missing }) => missing)).toEqual(["Bluetooth"]);
  });

  test("of the SDK itself has all names that it is asked for", async () => {
    const manifest = createRequire(import.meta.url).resolve(
      "react-native-permissions/package.json",
    );

    const folders = await readdir(path.join(path.dirname(manifest), "ios"));

    expect(folders).toEqual(
      expect.arrayContaining(Object.values(podNames).flat()),
    );
  });
});
