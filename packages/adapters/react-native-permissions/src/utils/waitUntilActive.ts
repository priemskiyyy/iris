import type { AppStateLike } from "@priemskiyyy/iris";

/** Ends when the person can see the app and tap it. */
export const waitUntilActive = async (appState: AppStateLike) => {
  const { currentState } = appState;

  // Any other word may stay for good, and nobody wants to wait for that.
  const isAway = currentState === "inactive" || currentState === "background";

  if (!isAway) {
    return;
  }

  await new Promise<void>((resolve) => {
    const subscription = appState.addEventListener("change", (state) => {
      if (state === "active") {
        subscription.remove();
        resolve();
      }
    });
  });
};
