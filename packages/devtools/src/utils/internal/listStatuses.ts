import { createStates } from "@priemskiyyy/iris/mock";
import type { Status } from "src/types/Status";

/** Everything that a platform can answer for this kind. */
export const listStatuses = (kind: string) =>
  Object.values(createStates(kind)).flatMap(({ status }): Status[] => {
    if (status === "unknown" || status === "asking") {
      return [];
    }

    return [status];
  });
