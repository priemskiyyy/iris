import { IrisError } from "@priemskiyyy/iris";
import type { AppStateLike } from "@priemskiyyy/iris";
import type { Reader } from "src/types/internal/Reader";
import type { Requirement } from "src/types/internal/Requirement";
import type { ReactNativePermissions } from "src/types/ReactNativePermissions";
import { createReader } from "src/utils/createReader";
import { waitForAnswer } from "src/utils/waitForAnswer";

/**
 * Reads and asks on Android. React Native keeps one place for the answer to a
 * prompt, and a library that asks by itself takes it. So this believes a yes
 * only when Android says the same.
 */
export const createAndroidReader = (
  sdk: ReactNativePermissions,
  requirement: Requirement,
  appState: AppStateLike,
): Reader => {
  const { read, ask } = createReader(sdk, requirement);

  return {
    read,
    ask: async () => {
      const answer = await waitForAnswer(appState, ask);
      const status = await read();

      if (status !== "denied") {
        return status;
      }

      // Only the answer tells a block from a no.
      if (answer === "blocked" || answer === "denied") {
        return answer;
      }

      throw new IrisError({
        code: "NO_ANSWER",
        message:
          "Android gave no answer. Another prompt was open at the same time, and only one of the two hears what the person says.",
      });
    },
  };
};
