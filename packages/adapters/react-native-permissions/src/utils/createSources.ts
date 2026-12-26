import { IrisError } from "@priemskiyyy/iris";
import type { AppStateLike } from "@priemskiyyy/iris";
import type { PlatformLike } from "src/types/PlatformLike";
import type { ReactNativePermissions } from "src/types/ReactNativePermissions";
import { assertUnreachable } from "src/utils/common/assertUnreachable";
import { createAndroidSources } from "src/utils/createAndroidSources";
import { createIosSources } from "src/utils/createIosSources";

export const createSources = (
  sdk: ReactNativePermissions,
  { platform, appState }: { platform: PlatformLike; appState: AppStateLike },
) => {
  if (platform.OS === "ios") {
    return createIosSources(sdk, appState);
  }

  if (platform.OS === "android") {
    return createAndroidSources(sdk, { version: platform.Version, appState });
  }

  if (
    platform.OS === "macos" ||
    platform.OS === "web" ||
    platform.OS === "windows"
  ) {
    throw new IrisError({
      code: "INVALID_CONFIGURATION",
      message: `native() runs on iOS and Android, and not on ${platform.OS}. For a page there is browser() from @priemskiyyy/iris-browser.`,
    });
  }

  return assertUnreachable(platform.OS);
};
