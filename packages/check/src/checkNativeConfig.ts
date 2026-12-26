import type { PermissionSchema } from "@priemskiyyy/iris";
import type { NativeFiles } from "src/types/NativeFiles";
import type { NativeProblem } from "src/types/NativeProblem";
import { checkGooglePlay } from "src/utils/checkGooglePlay";
import { checkInfoPlist } from "src/utils/checkInfoPlist";
import { checkManifest } from "src/utils/checkManifest";
import { checkPodfile } from "src/utils/checkPodfile";

const ANDROID_9 = 28;

/**
 * Compares what the app declares with what its native projects name, and says
 * what is missing. Call it from a test, so a forgotten line fails there and
 * does not end the app at the first prompt.
 *
 * @example
 * ```ts
 * const problems = await checkNativeConfig(permissions, {
 *   infoPlist: "ios/Tickets/Info.plist",
 *   podfile: "ios/Podfile",
 *   manifest: "android/app/src/main/AndroidManifest.xml",
 * });
 *
 * expect(problems).toEqual([]);
 * ```
 */
export const checkNativeConfig = async (
  permissions: PermissionSchema,
  {
    infoPlist,
    podfile,
    manifest,
    oldestAndroid = ANDROID_9,
    declaredToGooglePlay = [],
  }: NativeFiles,
) => {
  const problems: NativeProblem[] = [];

  if (infoPlist !== undefined) {
    problems.push(...(await checkInfoPlist(permissions, infoPlist)));
  }

  if (podfile !== undefined) {
    problems.push(...(await checkPodfile(permissions, podfile)));
  }

  if (manifest !== undefined) {
    problems.push(
      ...(await checkManifest(permissions, {
        file: manifest,
        oldest: oldestAndroid,
      })),
      ...checkGooglePlay(permissions, declaredToGooglePlay),
    );
  }

  return problems;
};
