import type { AppStateLike } from "@priemskiyyy/iris";
import { waitForTurn } from "src/utils/waitForTurn";

/** A prompt takes the place of the app at once, and its answer is there as soon as the app is back. */
const PATIENCE = 5000;

/**
 * Opens a prompt when no other one is open, and waits for its answer. It is null
 * when the app is in front for a while, and there is neither a prompt nor an
 * answer. Expo opens none while it still waits for the answer to an earlier one.
 */
export const waitForAnswer = async <TAnswer>(
  appState: AppStateLike,
  request: () => Promise<TAnswer>,
) => {
  await waitForTurn(appState);

  let stop = () => {};

  const noAnswer = new Promise<null>((resolve) => {
    const giveUp = () => resolve(null);
    let timer = setTimeout(giveUp, PATIENCE);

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
