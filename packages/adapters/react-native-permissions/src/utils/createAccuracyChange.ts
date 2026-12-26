import type { Reader } from "src/types/internal/Reader";

type AccuracyChange = Pick<Reader, "ask"> & {
  openSettings: () => Promise<unknown>;
};

/**
 * How somebody on Android gets from an approximate place to the exact one. No
 * prompt opens once somebody has kept the approximate place twice, and Android
 * does not say so. Settings always helps, so the first time is enough.
 */
export const createAccuracyChange = ({ ask, openSettings }: AccuracyChange) => {
  let shouldOpenSettings = false;

  return async () => {
    if (shouldOpenSettings) {
      await openSettings();

      return;
    }

    shouldOpenSettings = (await ask()) === "limited";
  };
};
