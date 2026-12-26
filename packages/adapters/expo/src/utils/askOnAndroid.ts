import { IrisError } from "@priemskiyyy/iris";
import type { AppStateLike } from "@priemskiyyy/iris";
import type { Pair } from "src/types/internal/Pair";
import { waitForAnswer } from "src/utils/waitForAnswer";

/**
 * Asks on Android. React Native keeps one place for the answer to a prompt, and
 * a library that asks without Expo takes it. Expo then waits for good, and what
 * the person said is only known when it was a yes.
 */
export const askOnAndroid = async (
  appState: AppStateLike,
  { get, request }: Pick<Pair, "get" | "request">,
) => {
  const answer = await waitForAnswer(appState, request);

  if (answer !== null) {
    return answer;
  }

  const response = await get();

  if (response.granted) {
    return response;
  }

  throw new IrisError({
    code: "NO_ANSWER",
    message:
      "Android gave no answer. Another prompt was open at the same time, and only one of the two hears what the person says. Expo opens no other prompt until the app is started again.",
  });
};
