import type { Media } from "src/types/internal/Media";

/**
 * Asks for photos and videos, or only for the photos of an app that names no
 * videos: Android refuses to ask for what the app does not name.
 */
export const askForMedia = async <TAnswer>(
  call: (media: Media[]) => Promise<TAnswer>,
) => {
  try {
    return await call(["photo", "video"]);
  } catch {
    return call(["photo"]);
  }
};
