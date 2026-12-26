import type { Adapter, AppStateLike } from "@priemskiyyy/iris";

/** Looks when somebody comes back to the app, perhaps from Settings. */
export const watchAppState =
  (appState: AppStateLike): Adapter["watch"] =>
  (look) => {
    const subscription = appState.addEventListener("change", (state) => {
      if (state === "active") {
        look("returned");
      }
    });

    return () => subscription.remove();
  };
