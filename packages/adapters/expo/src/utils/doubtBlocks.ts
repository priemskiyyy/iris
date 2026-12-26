import type { Source } from "@priemskiyyy/iris";

type Doubted<TSource extends Source> = {
  source: TSource;
  /** Whether this app has never asked for it, not even before it was started again. */
  isNew: () => Promise<boolean>;
};

/**
 * Android has no word for a block. Expo works it out from a refusal without a
 * reason to explain, writes that down, and is wrong in two cases:
 *
 * - Somebody closed the first prompt. That one never offers "don't ask again",
 *   so a block right after it is none, unless asking once more ends the same.
 * - Somebody took the block back in Settings, and Expo never heard of it.
 */
export const doubtBlocks = <TSource extends Source>({
  source,
  isNew,
}: Doubted<TSource>): TSource => {
  let wasClosed = false;

  return {
    ...source,
    read: async () => {
      const answer = await source.read();

      if (answer.status !== "blocked") {
        return answer;
      }

      if (wasClosed) {
        return { status: "askable", proof: "none" };
      }

      return { status: "blocked", proof: "none" };
    },
    ask: async () => {
      const isFirst = await isNew();
      const answer = await source.ask();

      wasClosed = isFirst && answer.status === "blocked";

      if (wasClosed) {
        return { status: "askable", proof: "none" };
      }

      return answer;
    },
  };
};
