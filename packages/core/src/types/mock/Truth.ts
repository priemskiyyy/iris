import type { OnlyPartial } from "src/types/internal/OnlyPartial";

/**
 * What is really so on the phone, whatever the platform admits.
 *
 * @example
 * ```ts
 * const truth: Truth<"photos"> = "limited";
 * ```
 */
export type Truth<TKind extends string = string> =
  | "askable"
  | "granted"
  | "blocked"
  | "unavailable"
  | OnlyPartial<TKind, "limited">;
