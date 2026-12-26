import type { ReactNativePermissions } from "src/types/ReactNativePermissions";

/** An app that does not name this handler in its Podfile cannot find out, and the SDK itself calls it granted then. */
const NOT_SET_UP = "location_accuracy_handler_not_set_up";

/** Whether an iPhone tells the exact place. */
export const isExact = async (sdk: ReactNativePermissions) => {
  try {
    return (await sdk.checkLocationAccuracy()) === "full";
  } catch (error) {
    if (
      error instanceof Error &&
      "code" in error &&
      error.code === NOT_SET_UP
    ) {
      return true;
    }

    throw error;
  }
};
