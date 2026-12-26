import { IrisError } from "@priemskiyyy/iris";
import type { PlatformLike } from "src/types/PlatformLike";
import { assertUnreachable } from "src/utils/common/assertUnreachable";

/** Which of the two phones this is. In a browser expo-audio opens a prompt when it is only read. */
export const isAndroidPhone = ({ OS }: PlatformLike) => {
  if (OS === "android") {
    return true;
  }

  if (OS === "ios") {
    return false;
  }

  if (OS === "macos" || OS === "web" || OS === "windows") {
    throw new IrisError({
      code: "INVALID_CONFIGURATION",
      message: `expo() runs on iOS and Android, and not on ${OS}. For a page there is browser() from @priemskiyyy/iris-browser.`,
    });
  }

  return assertUnreachable(OS);
};
