import type { Answer } from "@priemskiyyy/iris";
import type { Status } from "src/types/Status";

/** A simulated permission is what it says. Nobody has to find out. */
export const createAnswer = (status: Status): Answer => {
  if (status === "askable") {
    return { status, proof: "platform" };
  }

  return { status };
};
