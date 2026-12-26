import type { ExpoResponse } from "src/types/ExpoResponse";
import type { Phone } from "src/types/internal/Phone";

/** Every Expo module has these two, each under a name of its own. */
export type Pair = Pick<Phone, "appState" | "isAndroid"> & {
  get: () => Promise<ExpoResponse>;
  request: () => Promise<ExpoResponse>;
};
