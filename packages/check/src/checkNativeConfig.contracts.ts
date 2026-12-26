// Typechecked, never run.
import { permission } from "@priemskiyyy/iris";
import { checkNativeConfig } from "src/checkNativeConfig";

const permissions = {
  camera: permission({ reason: "Scan tickets at the door" }),
};

// An app for one platform has one file.
export const problems = [
  checkNativeConfig(permissions, { infoPlist: "Info.plist" }),
  checkNativeConfig(permissions, { manifest: "AndroidManifest.xml" }),
  checkNativeConfig(permissions, { podfile: "Podfile" }),
];

export const refused = [
  // @ts-expect-error without a file there is nothing to check, and the test would always pass
  checkNativeConfig(permissions, {}),

  // @ts-expect-error the version of Android says nothing about an iPhone
  checkNativeConfig(permissions, { oldestAndroid: 28 }),

  checkNativeConfig(permissions, {
    manifest: "AndroidManifest.xml",
    // @ts-expect-error Google Play asks about the photos and the background location, and not about this one
    declaredToGooglePlay: ["camera"],
  }),
];
