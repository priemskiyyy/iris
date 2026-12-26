import type { Browser } from "src/types/Browser";
import type { BrowserName } from "src/types/internal/BrowserName";

/** The status that a browser keeps for a name, and `undefined` from one that has no Permissions API or does not know the name. */
export const findStatus = async (
  { permissions }: Browser["navigator"],
  name: BrowserName,
) => {
  try {
    return await permissions?.query({ name });
  } catch {
    // An older Firefox does not know the camera and the microphone.
    return undefined;
  }
};
