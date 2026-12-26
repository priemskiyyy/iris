import type { OnlyPartial } from "src/types/internal/OnlyPartial";

/**
 * What a platform says about one permission. `proof: "none"` is an "askable"
 * that may be wrong, because some platforms admit a block only once they are
 * asked, or a "blocked" that may be old. The screen shows both as they are,
 * and `ensure()` finds out.
 *
 * @example
 * ```ts
 * const answer: Answer<"camera"> = { status: "askable", proof: "none" };
 * ```
 */
export type Answer<TKind extends string = string> =
  | { status: "askable"; proof: "platform" | "none" }
  | { status: "blocked"; proof?: "none" }
  | { status: "granted" | "unavailable" }
  | OnlyPartial<TKind, { status: "limited" }>;
