import type { Adapter } from "src/types/Adapter";
import type { Reply } from "src/types/mock/Reply";
import type { Truth } from "src/types/mock/Truth";

/**
 * A platform and the person who uses it. Everything is named after what it
 * acts on, and nothing waits for a timer.
 *
 * @example
 * ```ts
 * const { adapter, prompts, settings, app }: Mock<"camera"> = createMockAdapter({
 *   permissions: { camera: "askable" },
 * });
 * ```
 */
export type Mock<TKind extends string> = {
  adapter: Adapter<TKind, undefined>;
  prompts: {
    /** What was really asked for, in order. One prompt for two adds both. */
    shown: TKind[];
    /** Answers the prompt that is open, and throws when there is none. */
    answer: (reply: Reply<TKind>) => Promise<void>;
  };
  settings: {
    /** The person leaves the app, changes something in Settings and comes back. */
    change: (changes: { [K in TKind]?: Truth<K> }) => Promise<void>;
  };
  app: {
    /** The person was away, changed nothing, and comes back. */
    resume: () => Promise<void>;
  };
};
