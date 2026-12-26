import type { AppStateLike } from "@priemskiyyy/iris";
import { waitForTurn } from "src/utils/waitForTurn";

/** The answer is there as soon as the app is back. */
const PATIENCE = 5000;

/**
 * Opens a prompt when no other one is open, and waits for its answer. It is null
 * when the app is back for a while, and there is none. A busy phone may need
 * long to open the prompt, so nobody gives up before that.
 */
export const waitForAnswer = async <TAnswer>(
  appState: AppStateLike,
  request: () => Promise<TAnswer>,
) => {
  await waitForTurn(appState);

  let stop = () => {};

  const noAnswer = new Promise<null>((resolve) => {
    const giveUp = () => resolve(null);
    let timer: ReturnType<typeof setTimeout> | undefined;

    const subscription = appState.addEventListener("change", (state) => {
      clearTimeout(timer);

      if (state === "active") {
        timer = setTimeout(giveUp, PATIENCE);
      }
    });

    stop = () => {
      clearTimeout(timer);
      subscription.remove();
    };
  });

  try {
    return await Promise.race([request(), noAnswer]);
  } finally {
    stop();
  }
};
