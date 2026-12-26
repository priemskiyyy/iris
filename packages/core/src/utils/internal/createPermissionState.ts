import type { Answer } from "src/types/Answer";
import type { Permission } from "src/types/Permission";
import type { Settings } from "src/types/Settings";
import { assertUnreachable } from "src/utils/common/assertUnreachable";

type Actions = {
  ask: () => Promise<Permission>;
  change: () => Promise<Permission>;
  settings: Settings;
};

/** Turns what the platform says into what a screen can show and do. */
export const createPermissionState = (
  { status }: Answer,
  { ask, change, settings }: Actions,
): Permission => {
  if (status === "askable") {
    return Object.freeze({ status, ask });
  }

  if (status === "limited") {
    return Object.freeze({ status, change });
  }

  if (status === "blocked") {
    return Object.freeze({ status, settings });
  }

  if (status === "granted" || status === "unavailable") {
    return Object.freeze({ status });
  }

  return assertUnreachable(status);
};
