import type { ExpoResponse } from "src/types/ExpoResponse";

/** Whether Expo has never asked for it, and knows of no block. */
export const isNew = (response: ExpoResponse | null) =>
  response?.status === "undetermined" && response.canAskAgain;
