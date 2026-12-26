import type { ExpoResponse } from "src/types/ExpoResponse";

/** Calls a module. It says "no answer" when this phone does not have the kind, as reminders on Android. */
export const askExpo = async (
  call: () => Promise<ExpoResponse>,
): Promise<ExpoResponse | null> => {
  try {
    return await call();
  } catch (error) {
    if (
      error instanceof Error &&
      "code" in error &&
      error.code === "ERR_UNAVAILABLE"
    ) {
      return null;
    }

    throw error;
  }
};
