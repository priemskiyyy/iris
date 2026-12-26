import type { Answer, Source } from "@priemskiyyy/iris";
import type { Proof } from "src/types/internal/Proof";
import type { Reader } from "src/types/internal/Reader";
import type { Status } from "src/types/internal/Status";

/** A source for a kind that is granted or not, and never in part. */
export const createSource = (
  { read, ask }: Reader,
  proof: Proof,
): Source<"camera"> => {
  const answers: Record<Status, Answer<"camera">> = {
    unavailable: { status: "unavailable" },
    blocked: { status: "blocked" },
    denied: { status: "askable", proof },
    // Before Android 10 a location in part is enough for the background.
    limited: { status: "granted" },
    granted: { status: "granted" },
  };

  return {
    read: async () => answers[await read()],
    ask: async () => answers[await ask()],
  };
};
