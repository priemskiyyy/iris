import type { Answer, Source } from "@priemskiyyy/iris";
import type { Proof } from "src/types/internal/Proof";
import type { Reader } from "src/types/internal/Reader";
import type { Status } from "src/types/internal/Status";

type PartialReader = Reader & {
  /** Lets the person choose another part, or all of it. */
  change: () => Promise<unknown>;
};

/** A source for a kind that can be granted in part. */
export const createPartialSource = (
  { read, ask, change }: PartialReader,
  proof: Proof,
): Source<"photos" | "contacts" | "location"> => {
  const answers: Record<Status, Answer<"photos">> = {
    unavailable: { status: "unavailable" },
    blocked: { status: "blocked" },
    denied: { status: "askable", proof },
    limited: { status: "limited" },
    granted: { status: "granted" },
  };

  return {
    read: async () => answers[await read()],
    ask: async () => answers[await ask()],
    change: async () => {
      await change();

      return answers[await read()];
    },
  };
};
