import type { OnlyPartial } from "src/types/internal/OnlyPartial";

/**
 * What the person says to a prompt. "refuse for good" is a no that is not asked
 * about again, and "dismiss" closes the prompt without an answer.
 *
 * @example
 * ```ts
 * const reply: Reply<"camera"> = "refuse";
 * ```
 */
export type Reply<TKind extends string> =
  | "allow"
  | OnlyPartial<TKind, "allow a part">
  | "refuse"
  | "refuse for good"
  | "dismiss";
