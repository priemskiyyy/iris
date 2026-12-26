import type { ExpoResponse } from "src/types/ExpoResponse";
import type { Phone } from "src/types/internal/Phone";
import { isPart } from "src/utils/isPart";

/**
 * How somebody gets from an approximate place to the exact one.
 *
 * - An iPhone has a prompt for it that is only for a while. In Settings it lasts.
 * - Android opens no prompt once somebody has kept the approximate place twice,
 *   and does not say so. Settings always helps, so the first time is enough.
 */
export const createAccuracyChange = (
  { isAndroid, linking }: Phone,
  request: () => Promise<ExpoResponse>,
) => {
  let shouldOpenSettings = !isAndroid;

  return async () => {
    if (shouldOpenSettings) {
      await linking.openSettings();

      return;
    }

    shouldOpenSettings = isPart(await request());
  };
};
