import type { Answer } from "src/types/Answer";
import type { Cause } from "src/types/Cause";
import type { Settings } from "src/types/Settings";
import type { Source } from "src/types/Source";

/**
 * One platform, as Iris sees it. Take one from an adapter package, extend it
 * with `custom`, or write your own.
 *
 * @example
 * ```ts
 * const adapter: Adapter<"camera"> = {
 *   name: "mine",
 *   native: undefined,
 *   sources: { camera },
 *   settings: { kind: "explain" },
 *   watch: () => () => {},
 * };
 * ```
 */
export type Adapter<TKind extends string = string, TNative = unknown> = {
  name: string;
  /** The SDK that was passed in, for everything Iris does not cover. */
  native: TNative;
  sources: { [K in TKind]: Source<K> };
  settings: Settings;
  /** Calls `look` when the answers may be old, until the returned function is called. */
  watch: (look: (cause: Cause) => void) => () => void;
  /**
   * One prompt for several, where the platform has one, and which of the wanted
   * kinds it covers. Iris asks for the others on their own.
   */
  together?: (wanted: string[]) =>
    | {
        kinds: string[];
        ask: () => Promise<{ [K in TKind]?: Answer<K> }>;
      }
    | undefined;
  /** Who makes prompts wait for each other. Iris does, unless the platform has a queue of its own. */
  queue?: "iris" | "platform";
};
