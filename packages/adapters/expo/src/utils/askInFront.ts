import type { AppStateLike } from "@priemskiyyy/iris";
import { waitUntilActive } from "src/utils/waitUntilActive";

/**
 * Asks when no other prompt is in the way. An iPhone answers before it has
 * closed a prompt. Until it is gone, Apple opens none for tracking, and Expo
 * takes the one for the background location for a no.
 */
export const askInFront = async <TAnswer>(
  appState: AppStateLike,
  request: () => Promise<TAnswer>,
) => {
  await waitUntilActive(appState);

  return request();
};
