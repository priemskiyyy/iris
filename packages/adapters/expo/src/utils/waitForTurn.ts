import type { AppStateLike } from "@priemskiyyy/iris";

/**
 * Android says that the app is back before it hands out the answer, and another
 * prompt may follow the one before. It needs a moment to cover the app.
 */
const PAUSE = 1000;

/** Ends when no other prompt is open on Android. The app is then in front, and stays there. */
export const waitForTurn = async (appState: AppStateLike) => {
  const { currentState } = appState;

  // Any other word may stay for good, and nobody wants to wait for that.
  const isAway = currentState === "inactive" || currentState === "background";

  if (!isAway) {
    return;
  }

  await new Promise<void>((resolve) => {
    let timer: ReturnType<typeof setTimeout> | undefined;

    const subscription = appState.addEventListener("change", (state) => {
      clearTimeout(timer);

      if (state !== "active") {
        return;
      }

      timer = setTimeout(() => {
        subscription.remove();
        resolve();
      }, PAUSE);
    });
  });
};
